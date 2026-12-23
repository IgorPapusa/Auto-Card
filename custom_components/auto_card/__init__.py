"""Card Auto: specchio Excel dello storico auto (rifornimenti, manutenzione, scadenze, varie, km).

L'archivio principale resta il calendario locale (calendar.auto). La card, a ogni
modifica, invia qui l'elenco completo delle voci e questa integrazione riscrive
il file Excel. Serve anche il file della card, così non serve nessuna risorsa
da aggiungere a mano nelle dashboard.
"""
from __future__ import annotations

import asyncio
import json
import logging
import os
import shutil
from datetime import date, datetime
from pathlib import Path

import voluptuous as vol
from homeassistant.components.frontend import add_extra_js_url
from aiohttp import web
from homeassistant.components.http import HomeAssistantView, StaticPathConfig
from homeassistant.core import HomeAssistant
import homeassistant.helpers.config_validation as cv

_LOGGER = logging.getLogger(__name__)

DOMAIN = "auto_card"
CONF_FILE = "file"
DEFAULT_FILE = "/config/auto/Auto.xlsx"
CARD_FILE = "igor-auto-card.js"

CONFIG_SCHEMA = vol.Schema(
    {DOMAIN: vol.Any(None, vol.Schema({vol.Optional(CONF_FILE, default=DEFAULT_FILE): cv.string}))},
    extra=vol.ALLOW_EXTRA,
)


def _read_version() -> str:
    manifest = Path(__file__).parent / "manifest.json"
    return str(json.loads(manifest.read_text(encoding="utf-8")).get("version", "0"))


async def async_setup(hass: HomeAssistant, config: dict) -> bool:
    conf = config.get(DOMAIN) or {}
    path = conf.get(CONF_FILE, DEFAULT_FILE)
    version = await hass.async_add_executor_job(_read_version)

    card = Path(__file__).parent / CARD_FILE
    await hass.http.async_register_static_paths(
        [StaticPathConfig(f"/{DOMAIN}/{CARD_FILE}", str(card), False)]
    )
    add_extra_js_url(hass, f"/{DOMAIN}/{CARD_FILE}?v={version}")
    hass.http.register_view(AutoSyncView(hass, path))
    hass.http.register_view(AutoExportView(path))
    _LOGGER.info("Card Auto %s attiva, file Excel: %s", version, path)
    return True


class AutoSyncView(HomeAssistantView):
    """POST /api/auto_card/sync  {items: [...]} -> riscrive l'Excel."""

    url = "/api/auto_card/sync"
    name = "api:auto_card:sync"
    requires_auth = True

    def __init__(self, hass: HomeAssistant, path: str) -> None:
        self._hass = hass
        self._path = path
        self._lock = asyncio.Lock()

    async def post(self, request):
        try:
            data = await request.json()
        except ValueError:
            return self.json_message("JSON non valido", 400)
        items = data.get("items") if isinstance(data, dict) else None
        if not isinstance(items, list):
            return self.json_message("Campo items mancante", 400)
        items = [x for x in items if isinstance(x, dict)]
        async with self._lock:
            try:
                res = await self._hass.async_add_executor_job(write_excel, self._path, items)
            except Exception as err:  # noqa: BLE001
                _LOGGER.exception("Scrittura Excel non riuscita")
                return self.json_message(f"Scrittura non riuscita: {err}", 500)
        return self.json({"ok": True, **res})


class AutoExportView(HomeAssistantView):
    """GET /api/auto_card/export -> scarica il file Excel corrente."""

    url = "/api/auto_card/export"
    name = "api:auto_card:export"
    requires_auth = True

    def __init__(self, path: str) -> None:
        self._path = path

    async def get(self, request):
        if not os.path.isfile(self._path):
            return self.json_message("File Excel non ancora creato", 404)
        return web.FileResponse(
            self._path,
            headers={
                "Content-Disposition": 'attachment; filename="Auto.xlsx"',
                "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            },
        )


# ----------------------------------------------------------------- Excel


def _d(v):
    try:
        return datetime.strptime(str(v)[:10], "%Y-%m-%d").date()
    except (TypeError, ValueError):
        return None


def _n(v):
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return v
    try:
        return float(str(v).replace(",", "."))
    except ValueError:
        return None


def _s(v) -> str:
    return "" if v is None else str(v)


def _yn(v) -> str:
    return "Sì" if v else "No"


def _ppl(x):
    eur, lit = _n(x.get("eur")), _n(x.get("l"))
    return round(eur / lit, 3) if eur is not None and lit else None


def _maint_detail(x) -> str:
    p = []
    if x.get("kind") == "Altro" and x.get("name"):
        p.append(_s(x["name"]))
    if x.get("pos"):
        p.append("Freni " + _s(x["pos"]).lower())
    if x.get("note"):
        p.append(_s(x["note"]))
    return " · ".join(p)


def _parts(x) -> str:
    v = x.get("parts")
    return ", ".join(_s(p) for p in v) if isinstance(v, list) else ""


def _rep(x):
    r = _n(x.get("rep"))
    return int(r) if r else None


EUR = '#,##0.00 "€"'
KMF = "#,##0"

# (nome foglio, tipo voce, [(intestazione, funzione, formato, larghezza)])
SHEETS = (
    (
        "Rifornimenti",
        "fuel",
        (
            ("Data", lambda x: _d(x.get("date")), "DD/MM/YYYY", 12),
            ("Auto", lambda x: _s(x.get("car")), None, 12),
            ("Km", lambda x: _n(x.get("km")), KMF, 11),
            ("Litri", lambda x: _n(x.get("l")), "0.00", 9),
            ("€/L", _ppl, "0.000", 9),
            ("Importo", lambda x: _n(x.get("eur")), EUR, 12),
            ("Pieno", lambda x: _yn(x.get("full")), None, 8),
            ("Livello %", lambda x: _n(x.get("lv")), "0", 10),
            ("Note", lambda x: _s(x.get("note")), None, 40),
        ),
    ),
    (
        "Manutenzione",
        "maint",
        (
            ("Data", lambda x: _d(x.get("date")), "DD/MM/YYYY", 12),
            ("Auto", lambda x: _s(x.get("car")), None, 12),
            ("Tipo", lambda x: _s(x.get("kind")), None, 14),
            ("Dettaglio", _maint_detail, None, 40),
            ("Km", lambda x: _n(x.get("km")), KMF, 11),
            ("Importo", lambda x: _n(x.get("eur")), EUR, 12),
            ("Parti sostituite", _parts, None, 36),
            ("Gomme invertite", lambda x: _yn(x.get("swap")) if x.get("kind") == "Gomme" else "", None, 15),
            ("Prossimo km", lambda x: _n(x.get("nkm")), KMF, 12),
            ("Prossima data", lambda x: _d(x.get("ndate")), "DD/MM/YYYY", 13),
        ),
    ),
    (
        "Scadenze",
        "due",
        (
            ("Data", lambda x: _d(x.get("date")), "DD/MM/YYYY", 12),
            ("Auto", lambda x: _s(x.get("car")), None, 12),
            ("Tipo", lambda x: _s(x.get("kind")), None, 16),
            ("Importo", lambda x: _n(x.get("eur")), EUR, 12),
            ("Ripetizione (mesi)", _rep, "0", 18),
            ("Note", lambda x: _s(x.get("note")), None, 40),
        ),
    ),
    (
        "Varie",
        "exp",
        (
            ("Data", lambda x: _d(x.get("date")), "DD/MM/YYYY", 12),
            ("Auto", lambda x: _s(x.get("car")), None, 12),
            ("Tipo", lambda x: _s(x.get("kind")), None, 14),
            ("Importo", lambda x: _n(x.get("eur")), EUR, 12),
            ("Note", lambda x: _s(x.get("note")), None, 40),
        ),
    ),
    (
        "Km",
        "km",
        (
            ("Data", lambda x: _d(x.get("date")), "DD/MM/YYYY", 12),
            ("Auto", lambda x: _s(x.get("car")), None, 12),
            ("Km", lambda x: _n(x.get("km")), KMF, 11),
            ("Note", lambda x: _s(x.get("note")), None, 40),
        ),
    ),
)


def _sort_key(x):
    return (_d(x.get("date")) or date.min, _s(x.get("car")))


def _summary_rows(items):
    today = date.today()
    cars = sorted({_s(x.get("car")) for x in items if x.get("car")})
    rows = []
    for car in cars:
        mine = [x for x in items if _s(x.get("car")) == car]
        odo = [
            x for x in mine
            if _n(x.get("km")) and (_d(x.get("date")) or date.max) <= today
        ]
        odo.sort(key=lambda x: (_d(x.get("date")), _n(x.get("km"))))
        last = odo[-1] if odo else None

        def tot(t):
            return round(sum(_n(x.get("eur")) or 0 for x in mine if x.get("t") == t), 2)

        fuel = [x for x in mine if x.get("t") == "fuel"]
        liters = round(sum(_n(x.get("l")) or 0 for x in fuel), 2)
        spese = [tot("fuel"), tot("maint"), tot("due"), tot("exp")]
        rows.append(
            [
                car,
                _n(last.get("km")) if last else None,
                _d(last.get("date")) if last else None,
                len(fuel),
                liters,
                *spese,
                round(sum(spese), 2),
            ]
        )
    return rows


def write_excel(path: str, items: list) -> dict:
    """Riscrive l'intero file Excel (in modo atomico, tenendo una copia precedente)."""
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter

    head_font = Font(bold=True, color="FFFFFF")
    head_fill = PatternFill("solid", fgColor="1F3A5F")

    wb = Workbook()
    ws = wb.active
    ws.title = "Riepilogo"
    cols = (
        ("Auto", None, 14),
        ("Km attuali", KMF, 13),
        ("Aggiornato il", "DD/MM/YYYY", 14),
        ("N. rifornimenti", "0", 15),
        ("Litri totali", "0.00", 12),
        ("Spesa carburante", EUR, 17),
        ("Spesa manutenzione", EUR, 19),
        ("Spesa scadenze", EUR, 16),
        ("Spesa varie", EUR, 13),
        ("Spesa totale", EUR, 14),
    )
    ws.append([c[0] for c in cols])
    summary = _summary_rows(items)
    for r in summary:
        ws.append(r)
    for i, (_, fmt, width) in enumerate(cols, start=1):
        ws.column_dimensions[get_column_letter(i)].width = width
        if fmt:
            for row in ws.iter_rows(min_row=2, min_col=i, max_col=i):
                for cell in row:
                    cell.number_format = fmt
    _style_header(ws, head_font, head_fill, Alignment)

    total = 0
    for name, tipo, spec in SHEETS:
        sh = wb.create_sheet(name)
        sh.append([c[0] for c in spec])
        rows = sorted((x for x in items if x.get("t") == tipo), key=_sort_key, reverse=True)
        for x in rows:
            sh.append([c[1](x) for c in spec])
        total += len(rows)
        for i, (_, _fn, fmt, width) in enumerate(spec, start=1):
            sh.column_dimensions[get_column_letter(i)].width = width
            if fmt:
                for row in sh.iter_rows(min_row=2, min_col=i, max_col=i):
                    for cell in row:
                        cell.number_format = fmt
        _style_header(sh, head_font, head_fill, Alignment)

    folder = os.path.dirname(path) or "."
    os.makedirs(folder, exist_ok=True)
    tmp = path + ".tmp"
    wb.save(tmp)
    if os.path.exists(path):
        base, ext = os.path.splitext(path)
        shutil.copy2(path, f"{base}_precedente{ext}")
    os.replace(tmp, path)
    return {"file": path, "righe": total, "aggiornato": datetime.now().isoformat(timespec="seconds")}


def _style_header(ws, font, fill, alignment_cls) -> None:
    for cell in ws[1]:
        cell.font = font
        cell.fill = fill
        cell.alignment = alignment_cls(horizontal="center", vertical="center")
    ws.freeze_panes = "A2"
    if ws.max_row > 1:
        ws.auto_filter.ref = ws.dimensions
