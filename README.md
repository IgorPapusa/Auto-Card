# Card Auto

Card per Home Assistant per registrare rifornimenti, manutenzioni, scadenze, km e spese di più auto.
I dati restano nel calendario locale `calendar.auto`; a ogni modifica la card riscrive anche un file Excel.

## Installazione (HACS)
1. HACS → menu a tre puntini → Repository personalizzati → incolla l'indirizzo di questo repository, categoria **Integrazione**.
2. Scarica "Card Auto".
3. In `configuration.yaml` aggiungi:
   ```yaml
   auto_card:
   ```
   (facoltativo: `file: /config/auto/Auto.xlsx` per cambiare il percorso dell'Excel)
4. Riavvia Home Assistant. La card si carica da sola, non serve nessuna risorsa da aggiungere.

## Uso
```yaml
type: custom:igor-auto-card
calendar: calendar.auto
title: Auto
```

## File Excel
Percorso predefinito: `/config/auto/Auto.xlsx` (fogli: Riepilogo, Rifornimenti, Manutenzione, Scadenze, Varie, Km).
Prima di ogni scrittura la versione precedente viene copiata in `Auto_precedente.xlsx`.
