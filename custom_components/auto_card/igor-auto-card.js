// igor-auto-card — registro auto (più auto): rifornimenti, manutenzione, scadenze, km, spese varie
// Storico nel Calendario locale (config: calendar, default calendar.auto). Ogni voce è un evento "tutto il giorno"
// con i dati in JSON nella descrizione. La card legge e scrive via websocket e si aggiorna da sola.
(() => {
  const VERSIONE = '1.30';
  const TYPES = {
    fuel: { n: 'Rifornimento', i: 'mdi:gas-station', c: '#fb923c' },
    maint: { n: 'Manutenzione', i: 'mdi:wrench', c: '#60a5fa' },
    due: { n: 'Scadenza', i: 'mdi:calendar-alert', c: '#f87171' },
    exp: { n: 'Varie', i: 'mdi:cash-multiple', c: '#a78bfa' },
    km: { n: 'Km', i: 'mdi:counter', c: '#34d399' },
  };
  const KINDS = {
    maint: ['Tagliando', 'Gomme', 'Freni', 'Batteria', 'Cinghia', 'Altro'],
    due: ['Bollo', 'Assicurazione', 'Revisione', 'Altro'],
    exp: ['Lavaggio', 'Parcheggio', 'Multa', 'Pedaggio', 'Accessori', 'Altro'],
  };
  const DUEC = { Bollo: '#fbbf24', Assicurazione: '#60a5fa', Revisione: '#2dd4bf', Altro: '#a78bfa' };
  const dueSpan = (k, t) => '<span style="color:' + (DUEC[k] || '#a78bfa') + '">' + esc(t) + '</span>';
  const CARIMG = 'data:image/webp;base64,UklGRmwYAABXRUJQVlA4WAoAAAAQAAAA2wAAZQAAQUxQSEAHAAABR6egkaSGXYp/z18ABxGRg1cJqfIonSpvUqRVLh4AKZKlypd8JxS0kaTs7j3/+1fMICCi/xMAgF30lTgJcLFy7AizhVmnJm2LRyh9iUec25fknHO7LDvH6cZqE7bCKRKWsP8/JEn6fP+RWVVT2cVBtXtsz7SNWdu2Tnuybe/Jtm17d2zbaHdXNTLj/z1EZGRmVT31f/YWERPAnPAZ/sVhYRI08LgPfOyz67BSBE4dHnjcZ163Bs1FBJ5hf99Oa+Gql84n9CDIVdzGs5sE2BDsGXXvPmVuji3eTnclINLVANizgNSdSPHovqldhBBm0HA/KGjxvlztQpUIcO6aXG102Z01g8PUbgB55giBRaS7OmlR/dzBNaP3Xfyz60EzZ/0CC9E/eA9SmavMO3V9P489hYo7dmWF2r0XZzdc2bxXZcKeRgIRKe87KbNoHbOxP5Lt/fNk1jxxlfPhDcNqULzm4rdfwMwdkikuqUe7bNlYLkDNky88/oIRIFeFQMXDOyc/+MsyIBhPC0k5pacsuOfuMxY+cVOwcN8gxX253KhTmgtwBts/9G3cDQPqjRQptbb/KVfZhQtaBdyoQwSJinY7Z/DQX6Jwtvsvh27YDeqdRARlS05pbBo8Y+ntty0fySiPFlYAyGUJRNEx1q99yn66GZBjb3L+vWvMAiy6mUui+8aB8kPxku/8earZKynCwLnLViyZOFm0jSoTRRdEh/bBj38Dd6R9Bgb63AORbWtYFO12qiB6bResAPmlh//1uZ5IkcYZq9ecNQ5YEYGFmIbWwRuiOnHtmr/Hox565uKmuofrZ2RmFjQOEP9yLOqaYPzxTzl9DCIQmN4WXc1b/ZMNeq7ZALCtME7XAzzn+cshIjED7W44I4bYq8Bs2iKoOxInfuIZfdFBzKJGVq9mWaHQDYnn//VBOzDnP/QA7sRm8DhykYKXTgZ3oEwgkYCWbz9IdcVbIyINHe64BlXizz/CpOPvrqJq4DM3ZzEZon70XlRBd/+UhIzh1g+aKp/4XsjTAfmWRahN4OO3ZE4IrNfabWDBQpLSXDBBaLdpMColxBlPp+KITFJGnYLbHUJpIc5cXKbYP0FyHj9Bm8WrUFoo9q9TCUSS02HCbeb1JUdgyWibzUdFJQact7jNPExy3r+zjVF61BcUlI+dSHIqnvbkAjTG0wOZ8hgTBLVBKZLGShOVtWKCmGZBnDCGUsNh938KcPp4TA553qllf7knODVwbUHZCaNWcohm2SlDJkFVFklWxcbqdIEjlqSMmymDkiZtlTKxmS7Wnn+mC4oPJwzUksb/t6klzZ0HlCzm0gcVUwVkklVe/KMUcUnw+FcTxBIgwxvSw2H73xBu5P5QgnDTFTIvfuaeXU8ipIZYepQXvvwlDdK0L4x+4nGOQulhdh94yvsJIkUVv3fXI28PpEkME/7deQ2FJNHBB2jVdv85T5EY7vgVcPAr92cxPWCsAaqx+nlWckRfehtAbKwUSg30YFOA4yGTmmb7TyggosFpoV9fplgAFI0SQn7swwTaO+ZOB8Wjn/cwVcVAHSUDjz/LquT5y0lF+ajHC1cBTj8bp0Fs1fvoODtO2HM/uTaeWx3FfOoOavacjzNPRHQs8b/LdxGIETw72V0Ks4lNzOiqxa0rnrVpMdjBBmm2mY62BEYzJQaiUVfAoKVbnzKxjMkGQJQLUgc2SF2zwIDA6sC6+2dTmWMnap7xxKAyxwARZ8QwIxyzm2+oYbquCMNjawbvOfK05fni+ZTnquKM0ghSJZcIRwWASDCgKvlbvk5OF8c+vz6Gkoy9Ny1cBHeOD0cLhKaR7aDrXn81pocSkdLh/JQTW2uObYX8pMVUbt790MGJ0yQgChVsK5QQA0QgQAyAo8CSiPrbl6dqj1wX5EqisYC2B/7wsUtOOGnF+McueOcopZHQO4NNBrS+/YVbRK+FZEVT7LdaK19UjwIW7DgYXL/4t9snF57ev3m0ef5iiBbOgMMR16/9/J5jtjzyd5SPnNL3j9Nf08iPoNwRssOgb/yyE+/fUWYu/fsUQJZz4dpzYn7k+bU+HIPVgUpcMA6i6Kmr7v/Dr1rBPWsrJHIqT+w6TNUQN753gYcB9v9138E/TQbX7r6T6ufNa606riXykVVHU9zfihmmw+PHEMhHrA1kUcoJNsDIaQPrlq+k81yAs0Jxjw7+Z1/t4ltu3QUhMr1VcFm5ZBARWDbSv3UkV/zrX3PKA0SpYEI0besnbji+Sbb7T4f76ERsPDkGUNyyBQwgE2xKRx+7evlDC/tdwcdkFCf3BNeuvXngvr+5eUsLQLKZiapmygWmvVDBBpn2AVxiKsp0mhtQHHxWfxQVhSWIaMnkUEbFuOKElkCX3lJDj+yhVAibWTa0s+mxVCHSmQosX27RRSnS01BiM0d1mABy4gDdlqzu2SVzVnlstR2zpknS2jwRfnAfTpK9lz05+8Z7EAlqHfjwhqHv7xOzMVZQOCAGEQAAMEgAnQEq3ABmAD5hLJJHJCIhoaSSS+CADAlnDLRLMAGKZgu5pwMkOXIeJX6s3Ogdcj6AHgZ/Cx+5Ho7Zrv/b/wU/Wv5V+PP4T8lvPXx7+0/c7+x86XrHt7vvP7x6P+C/yC1CPyP+d/6bvme9c2L/VegX7c/Sf91/cvW2+h/4XpR9avYA/VP/aeUt4q33H/SewP/Kf6r/yP7f7B//H/pPS1+gf4//v/5n4Ev5d/WP+L/dv8Z1xnsl/rmvurETohB+rL//PiPEQXLIt7d4mwWa2GR+ylCOVCTvMrDBDp9aywCTOvg+v5UZjFI1658fcvsA4eYzosloAD/88CaAoYzqNsPgo/sloOcZiv6YPTSNmI2DAG0vrkwdc4b7aJ7NOC+Pg9bk9xP45+eBb+7gQ8MikD5WwKQt3nRJU0BxOhyQxqfhhypzd7g5//xG0qpLDfCgdzQLIFna0QoqEP4Sihhuqq8SFE0TiCznZCInuPCYuZGdjD2hwDms+h8kXuaeVya2oVEGnx/DrjzHYFzt70Be+gftFFU322+B4LXc1msOFYj4k+soWhiyltNczqA0KnHTlTXZj+H1fPMpFbXk7t/R9HCo4anyjtjXNyT+nl8as+pWzE+U7rlt8/EzcLWhefJ0BlZLWhcDu166G2GRnzIIWHsWsmn6S6pmFfV9PLKHERkddvkxuBPO0Uu94HowdV03KmeWC13LI7HfPz0WRa45ZDPzxHa/Wu5mRXnubbn6KNFvXDtgIP80VDyU3izc+kFMnG3sScdzYSDCgAD9Ilq/JT1ohQHiFz6RWif1pksjiK1A/2QuD/4tWWri+UoGFH9bYcG5JjJyPpHhz8phv5UhZ68XpboY94c0Ju9I79GkcJa4lf1RUS/xRrwZyW8LYlFwcIJFhZbtA+b949YPEz4Qsft6J3GCUe6sb2XvzHXWpYNul+0gyRLC4F1Dqfz3fWkzS2/6kGd2dQyDpgO5WCXhdxQk4dDkjnwupSxD10hb+I4sksYXD0+FrApxmJNcpDKLb1Fzku8EsxniEUKeHbDlZxKWI+5YFZKbjjUedx9Jv/IytKyCNNglFIXfMcpjB6FVrPKWbN7XrQxeOChM6Fc7jvPMeELI696GyF2PEn49O15/4x9Z1ZUyMUIu+8E1eE897a5YtW2TTKFKOXZ6nNKalLm01ApUCyI2j/C2U//+VeZuZZ3c3lieh66EPjANcntFXanJ7MxEv0JBZiDa0g8xl5KRvg/GEUDdVNPuX7GfnAaCS17XsvjDYX4w0fmAXIaouAeffIkSDu2Z31nf2Wx1wq0aiEzw3wYfYeBWu3EwsqpsH8Kc+iejWil7uCTvccOUo0HjasyQIdx27ZBwONEeHtH75x4ZRw88Vw5aHzLrzWWlUOcGjatcAzyi8fqeTIaXqm/9DTmpCbFBP/xlxVMW7uyXctIbSezJTPs4Rc020qUNj8s4zwkoVx0v2foYuMzrkOGRKZN77W4RzEBi4wsUf4WQixvn1YSvbibIUpQ8RAkmMo9yMTYCm45qWSqHgpngKSqki6klcO2KXI+zsWLtjLi0i1snQjSe3OprdxArcxoY1rqDtxFp96YtlX6Ob+DEjsXpZIqQFiKHFIfiOs2qf/chr+WS0fywjAw1O8R13wGW5PP1TB3sy6EH+a+fI3DsdpR/qQkGf1RG3ilSYEZlcjcyJRj2xJV4o7PDHrOrProtbeOQMkeZSrfyXyX63AgXwHR531PxgVuv7mgc7IULn2KhgfByTW22CyXY2UPlJ2PQLY28mXM1p8tjEsPmqIWhcXDGt0lwuhcBPHjJ8TlqrQpnzpVEZI2Or02ajFX0wcV8g5ZLE9AG2OLb9DVDkTUc8LpBMToYHqAssNFNwyGAu8UeH49QqPrlcqRxKqrp4AqLsMFxdWeCrETsYbeDO2G+p3pSeFNjHrTcTUmqlRQV4Lu5dwY8i3a/E5K40dzlZDWIqgfkh3j2Xj+oih8D1jsBRi2HcpMPlgyY9GkOkpPTOzmX/G8BNcccI6uO9vhz/tUSUtg48WLYJaHQ0dOvAUriEyoWSflVyZp/NI68oBpyafQGVU7wRq3cgkuXemQcwAvOSw74QgNL/O0kEgmJ3ZdBUlMZNVjUPkvsEV/siY05nLjUpFVEPqsTW7Uby1w7vkO/sidXmOOOxrVlM907Y/EsmnKDR2QV7KNwCh3sSD1X62jJsWkioQAlweRpGU1+c0/wNXGEh3r0Y546aZxOjTKY5IeWGJ10ry/8AsDAFXUWhddkk0ncb/5pX9kp1hPw7lXpgwbkIFEJi11X7P718fn9Wvj8ZZSqZNxjwiSDTflFeVKBDOC2iy4Iw0JKMrV0wVM/552RN9EJ+aowaaX5cARm0BtS1Pl7bxU1cflBzh4cRvft1gLMDCehiO6GX2ZhatV00pq07YoB3X/K/lQJmSVa8xSsv+5nV5+p7ojmJ2PUziCGoqUH4xV4VRvEIXPwnDsvxVFsLWQ6Zwu4m//tB6M8XtXqsThwqUCNQpaysRjuPQPzwrIrZfihOu37CtzunJLgOVVqpCW7ipprjYijUKexGc1HHKsL9mi4M7pi7Pkf22707PCvfVUYyFeRulN/Qn/xM0fXOetzv78ES2WpcY0AS7wkjc1YpyyLlkmbwoaP5ZEKxhPvhOIBVe9R63MD72JsH4HZqM2OD9bXDbKiLRs7GPo9TX34toeScsj1q48lN12UhgInrSOFpbgn0FZW/Qim8B9X8vbjzZVK4PX/kV2WZhtXbodLPL9xW2D/zAgTRfjGd+EkJmVwC0QtHwKxAuTfqCGhj0bj662JQCD2UMaCRKaCX1Jp+WY60pTQA+8TVJ0DtFT7Njv/jS1dP+jM7X8Q/iW/6df/kBzJez9byQc3olt7KaAnRU1zY0JWt/hyHUMyAY2Jr8R7TGTMhP3aDUa0x52wAPv79cvYFw0JcunSkvKzHWAO4fsMsINFyzmqWU5RNRZuDYdhD1iME0Rw9fb7gu4bQI1gdYgHK9PaQm3ljuVAPopO5mH2jO1HSQt3xPDMu06XOAoX8Cy/1Mh93EtQGdoVoCEaJ6tTEPvxjOLxEdKAR+CNyt3d2JFSkKyF7nSHlEyjsUZ3IdN/Z2npNBdgMiSVA1lOhlZBaZLyZBKPQLz8ruIs0ZfwU1lv00iPIOCWo2wvg2+YX0KZsczagqOqEiIULqHY5/N/rRc91h+yrISYaYX0vQqv7+RHV0UeTRnKveBs6VQCutWUNqlueI001cS3CVeOOixZ4gdAyNyt43VFhIRy7WpQWc3YqYyWuGAE2EGgCvDJrWfMT8UnSv/HAMaYGNdDMJr1YB6+U+Bh93oPxUFLNONe39GPRLA/loW65hRZoxOekbsTar32ZHG7XmjmtMLBP2WWAjOCwzhUm7peAn6ml9g/kRiJ/QkGOrt/Q5i9NRLkc2ojttHs1kn5axN7n8j9phybSdjWWobP1PaZxZZebbaaTB5YXkiyJgoGlZCQhYNi7WDkWHIYd7zljfatvLWZW45wqh+nnGfX+AmKRIpzvw+T+eftzyEBN1zBb7pDBDa+Vj0Wd0Rbh/514XVBHYbzp+ccl3n1kQO1oo4//WWPky9gudavrUCSpBtqiuYVUMDZ+ZMHI7pKo2JkjAXHKV2PJgaDC4DubY70sZCzHxUEnh9NkRJHPJcppG9C/Xgg4X8XsRmE+/1K/D38K5AD1kFjo37St5bKtd2zSSZNkPnzMSsR0ETPnoWN+nBD1GhPjanQTxnuvFoEnvkX3E+Jc07RVbYsS4twGr+WzSv43swCe6hno3aiDdPhwpDbTd4t241ej+1OOrRAuMoI3Q3yZktV57yj3MZRUGotEByh3RbhGQAtuEOnx97sphYnOqJB+dlD/l3Pl1E5Np5bVfmWRRwnkIhbW2/o256CR6UPKYZE+C8HyW4sEil7+/fh3z8tkE1efPW5cR1r0RU/wXGr/e5QecUZrqkTi3s4w3oe0R6DU5v6jMyflD1NX8EbccXaipzzKKuV+AsOSjRRAOAoAw/yobJQbz8ItpFQmGE/1dFo8k/kalPEA9G3iE5ep9yJQ5a9yQtLF8TYCqAyuIZWbEQ+vG2lxEh1rFmK6CCiRtoPalycV7rFZJKGCBJ6FOugoS9gDe7X0LHDlwo53h3a2zZaOHKfnZmgOkThHFmvNp/n1ivTKzFLlQxPQuG89PEjmAQJ1D29aZz7Mta8S4nBmlehxIwd5jjdoMJT7sGTjiTYnjq2UaWwPz0a+SJC1y4pRe7IEjeecKkVCQgpmoN4/n7KNWQBm2wMiONVS/B0KBNEoa4NPd0Lm1a7TwEAkCWAQGPX5eKGdYcypIF+Ured4h9bz2mwp2Ghk4amHvnJef66MFIX5vTA81Y7SZKmrEyD3Jj8TYZCFlDE8ZYEq9is+TO0wIZWLBNnvUYd5P5GEBHFRji70rA+h/tx/F6ELwfcawyqdqS8/w0NKQeuzLh1XcCh7cp7X7ndbT07eYBTZ3S2wVY8GVcwocQX4WFksGcOW4yXfhXhqCC+NVkiYnKlA9IridRM28Y+zoFemOFPaQzDpyqEAr9pi7DgCF+4Q/hXC9C8+n9cQmggJV3aj/t1WmPqwaNr9Z2VMrp0J64lwgu908S8m0+ZfgSgj3jLUJ7a0s7VO/fOTSj6+BYJ4CAqnT9WWgnY1Q9xpIv2Vskuav0/Lct20NImTBZZsylMsbCZcMkld3WSQaDMlMRbgP0FMb9iuWJu+gD2vWj7I+K5fIeGluiJhpaaAoi/NMwf5uBS15yF5Boiv05riqGC4+1Czj0+A7vDjLDqPYhmcbKeRNeQZLiZoIcAqqqlTqP0RCIkvpUD9kYC79ArJmRN3MvE4sx8T5Tp13uufBG8XHiUEHADJKKAGoJQdY+SKP6xKa+zWsaC0P8Ah6ZR65h1hCom1Gj32Gno9Sq1yStwhKLQwDHUvDqVCGAJnT4jVJNBNak2K77X8UbNHHkERf8Mxks3FnpgFmAygtqExyKcwdlzbIs+DoMJVCMDuUWt+l2rGXkpgbkXRmKZDC5BsTUA8XkeS/E4N9E6V5jKGLEwrrhcgyLPTZfXkqPNWP2VB7jfvvTGngsazVdau+wVeRBAnt6cThcFJq3UEjUXvb4U4YPKgdM4LKo3/vn7ZPKfw6fIRc/aLrJ/JS2Qa6tCb2gvqg6wU95KmstME6J4fgZjfLnDAh1Ndj9+kYUK+gc81jNFXfgZcXJmvi17E0rMq7LuQ/8qyiugm8YghcbAxBP73426nBfv2PRX1+AEy7uCzFselpzCjTN6NZb4IE5HHuS4mj3li0xETL5TKWAi9orXd6yD9fYouWL5w+Y7AKWo6RMWFPZsn/mnyphKwnZvAwkpGFPGKUt/5VX0ddjORDDG5Mv+C8vqdHOeZuvTeJD2B+94lVxXq9rWKQe8NGOaCB8SNzhWZ1GeLB96qwnVVPD28j9CbZ85t8T3N95wqOJ/9ZkR9wJrlf9gvw7emhQstvstCdOGI8fmyYM1FMOFBLkU99NGbFoA/XwFvBTxD8DCfx33YXLIhE2Ex4jW0XykjH4U1wj++2MMD57FP2n/YRoACF/LSGfc5yv9kGMt4efhEG4dCnEyAAANBEaGl//2MIAB+6G0Q+5ZiV6vv10rEzXCAkrLhdweI8hXF9dOY9OQ8R5CuL7A+1+///Vrj2THOxQRT+mr1hCNmW/4w17HDY1KsP1xC//27uMFHQdULrEHIz8l/eWPC/yHogaX3yU9gSv4WGfuH/7ubz7/94h/740zDYuSIR5NQ/Ac3NQ5/f3/E8Sv5RR8QDvON+V8b/tCZ3yASgAAAAA=';
  const PARTS = ['Olio', 'Filtro olio', 'Filtro aria', 'Filtro abitacolo', 'Filtro carburante'];
  const MC = { 1: '#38bdf8', 2: '#a78bfa', 3: '#34d399', 4: '#f472b6', 5: '#facc15', 6: '#fb7185', 7: '#22d3ee', 8: '#fb923c', 9: '#a3e635', 10: '#c084fc', 11: '#f9a8d4', 12: '#3b82f6' };
  const TABS = [['home', 'Panoramica'], ['fuel', 'Rifornimenti'], ['maint', 'Manutenzione'], ['due', 'Scadenze'], ['exp', 'Varie'], ['stat', 'Statistiche']];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseYmd = s => { const p = String(s).slice(0, 10).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const addMonths = (s, n) => { const d = parseYmd(s); d.setMonth(d.getMonth() + n); return ymd(d); };
  const daysTo = (s, today) => Math.round((parseYmd(s) - parseYmd(today)) / 86400000);
  const toNum = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(x) ? null : x; };
  const fEur = v => v == null ? '–' : v.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
  const fN = (v, dec) => v == null ? '–' : v.toLocaleString('it-IT', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
  const fDate = s => parseYmd(s).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
  const ls = {
    get: (k, def) => { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (_) { return def; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* ignore */ } },
  };
  const latest = (arr, key) => {
    const m = new Map();
    arr.forEach(x => {
      const k = key(x), o = m.get(k);
      if (!o || x.date > o.date || (x.date === o.date && (x.km || 0) > (o.km || 0))) m.set(k, x);
    });
    return [...m.values()];
  };

  const CSS = `
:host{display:block;container-type:inline-size}
ha-card{position:relative;background:radial-gradient(120% 80% at 0% 0%,#14395c 0%,rgba(20,57,92,0) 60%),linear-gradient(165deg,#0e2640 0%,#0a1a2e 55%,#07121f 100%);border:1px solid rgba(148,190,230,.16);border-radius:20px;box-shadow:0 10px 30px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.06);color:#e8f6ff;overflow:hidden;-webkit-font-smoothing:antialiased}
ha-card::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,#fb923c,#fbbf24 40%,#38bdf8 100%);opacity:.9}
.w{padding:14px;position:relative}
*{box-sizing:border-box}
.head{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.logo{width:42px;height:42px;border-radius:14px;background:linear-gradient(145deg,rgba(251,146,60,.28),rgba(251,146,60,.08));border:1px solid rgba(251,146,60,.35);display:flex;align-items:center;justify-content:center;color:#fdba74;flex:none;box-shadow:0 4px 12px rgba(251,146,60,.15)}
.swbtn{cursor:pointer;padding:0;font-family:inherit}
.side{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:6px;margin:-30px 0 -24px 8px}
.carimg{height:140px;max-width:58%;object-fit:contain;filter:drop-shadow(0 2px 6px rgba(0,0,0,.45))}
.swbtn2{display:inline-flex;align-items:center;gap:6px;min-width:136px;justify-content:center;padding:8px 16px;border-radius:12px;border:1px solid #34d399;background:linear-gradient(135deg,#6ee7b7,#10b981);color:#06281c;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;box-shadow:0 4px 12px rgba(16,185,129,.3)}

.title{font-size:17px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;flex:1;color:#f3f9ff}
.chip.addtop,.addtop{background:linear-gradient(135deg,#fde2b3,#fb923c 55%,#f97316);color:#1b1206;border:1.5px solid #fdba74;box-shadow:none;font-weight:900}
.apop{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:5;width:min(300px,86%);background:#12304d;border:1px solid rgba(143,195,230,.35);border-radius:18px;padding:14px;box-shadow:0 12px 36px rgba(0,0,0,.55)}
.apt{display:flex;align-items:center;justify-content:space-between;font-size:14px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#8fc3e6;margin-bottom:10px}
.apx{background:none;border:none;color:#e8f6ff;font-size:22px;cursor:pointer;line-height:1}
.apg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.apg .btn{padding:16px 8px}
.apgs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.addrow{display:flex;justify-content:flex-end;margin-bottom:10px}
.addbtn{display:none;width:auto;padding:9px 16px}
@container (min-width:900px){.apg{grid-template-columns:1fr}.addbtn{display:inline-flex}}
.ico.blink{animation:ring 1.2s ease-out infinite}
@keyframes ring{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--c) 75%,transparent)}100%{box-shadow:0 0 0 10px color-mix(in srgb,var(--c) 0%,transparent)}}
.addcar{display:none}
@container (min-width:900px){.addcar{display:inline-block}}
.gtitle{display:inline-block;font-size:17px;font-weight:900;letter-spacing:.02em;text-transform:none;background:linear-gradient(90deg,#fb923c,#fbbf24,#34d399,#38bdf8,#a78bfa,#fb923c);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:gshift 6s linear infinite}
@keyframes gshift{to{background-position:300% 0}}
@container (min-width:560px){.gtitle{font-size:34px}}
.chips,.tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:10px;padding-bottom:2px}
.chips::-webkit-scrollbar,.tabs::-webkit-scrollbar{display:none}
.chip,.tab{flex:none;border:1px solid rgba(143,195,230,.3);background:rgba(255,255,255,.05);color:#cfe0f5;border-radius:999px;padding:6px 13px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit}
.chip.on{background:#fb923c;border-color:#fb923c;color:#1b1206}
.tab{border-radius:10px;font-size:12px;padding:6px 10px}
.tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;overflow:visible}
.tspace,.tcamb,.tcambm{display:none}
.tcambm{background:linear-gradient(135deg,#6ee7b7,#10b981);border-color:#34d399;color:#06281c;font-weight:800}
@container (max-width:899px){.swbtn2{display:none}.tcambm{display:inline-flex;align-items:center;gap:4px}}
input[type=date]::-webkit-calendar-picker-indicator{display:none}
@container (min-width:900px){.tabs{width:50%;margin-right:auto;grid-template-columns:repeat(4,1fr)}.tspace{display:block}.tcamb{display:inline-flex;align-items:center;justify-content:center;gap:4px;border-color:#34d399;background:linear-gradient(135deg,#6ee7b7,#10b981);color:#06281c;font-weight:800;box-shadow:0 3px 10px rgba(16,185,129,.3)}.swbtn2{display:none}.tab{padding:9px 10px;font-size:13px}.fsplit{max-width:50%;margin:0 auto}}
.gear{background:none;border:none;color:#8fc3e6;cursor:pointer;padding:0 0 0 6px;vertical-align:middle;line-height:0}
.gear ha-icon{--mdc-icon-size:16px}
.tpanel{border:1px solid rgba(143,195,230,.25);border-radius:14px;padding:4px 12px 10px;margin-bottom:10px}
.chip.on{background:#fb923c;color:#1b1206;border-color:#fb923c}
ha-card.light{background:#f4f8fc;color:#10243a;border-color:#c7d8e8;box-shadow:0 8px 24px rgba(30,60,100,.12)}
.light .title{color:#10243a}
.light .lbl,.light .sec,.light .empty,.light .chip,.light .tab,.light .btn{color:#244a6b}
.light .chip,.light .tab,.light .btn,.light .hero,.light .tile,.light .apop,.light .msg{background:#ffffff !important;border-color:#c7d8e8 !important}
.light .big{background:none;-webkit-text-fill-color:#10243a;color:#10243a}
.light .tpanel{border-color:#c7d8e8}
ha-card.custom{background:var(--iac-bg) !important;color:var(--iac-fg)}
.custom .title,.custom .lbl,.custom .sec,.custom .empty,.custom .big{color:var(--iac-fg);-webkit-text-fill-color:var(--iac-fg)}
.cw{display:none}
@container (min-width:900px){.cw{display:block}.statch{display:none}}
.tab{white-space:nowrap;text-align:center;min-width:0}
.tab.on{background:rgba(96,165,250,.22);border-color:#60a5fa;color:#fff}
.hero{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 14px 14px 18px;border-radius:16px;background:linear-gradient(135deg,rgba(56,189,248,.16),rgba(255,255,255,.03) 70%);border:1px solid rgba(148,190,230,.2);margin-bottom:10px;box-shadow:0 4px 14px rgba(0,0,0,.2)}
.hero::before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,#38bdf8,#fb923c)}
.lbl{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8fc3e6;font-weight:700}
.big{font-size:34px;font-weight:800;line-height:1.1;letter-spacing:-.01em;font-variant-numeric:tabular-nums;background:linear-gradient(90deg,#ffffff,#bfe3ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.big small{font-size:15px;color:#8fc3e6;-webkit-text-fill-color:#8fc3e6;font-weight:600}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.tile{--a:#38bdf8;position:relative;overflow:hidden;padding:7px 10px 7px 14px;border-radius:16px;background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.03));border:1px solid rgba(148,190,230,.14);box-shadow:0 3px 10px rgba(0,0,0,.18)}
.tile::before{content:'';position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:0 3px 3px 0;background:var(--a)}
.grid2 .tile:nth-child(6n+1){--a:#34d399}.grid2 .tile:nth-child(6n+2){--a:#fbbf24}.grid2 .tile:nth-child(6n+3){--a:#f87171}.grid2 .tile:nth-child(6n+4){--a:#a78bfa}.grid2 .tile:nth-child(6n+5){--a:#fb923c}
.tile .lbl{font-size:10.5px}
.tile .v{font-size:18px;font-weight:800;margin-top:1px;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.tile .s{font-size:11px;color:#8fc3e6;margin-top:1px}
.sec{display:flex;align-items:center;gap:10px;font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:#8fc3e6;font-weight:800;margin:16px 0 8px}
.sec::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,rgba(148,190,230,.28),rgba(148,190,230,0))}
.row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(100,180,235,.1)}
.ico{width:36px;height:36px;border-radius:12px;background:color-mix(in srgb,var(--c) 18%,transparent);color:var(--c);display:flex;align-items:center;justify-content:center;flex:none}
.rm{flex:1;min-width:0}
.rm .t{font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rm .s{font-size:12px;color:#8fc3e6}
.rr{font-size:12px;font-weight:800;text-align:right;white-space:nowrap}
.rr.red{color:#f87171}.rr.org{color:#fbbf24}.rr.grn{color:#34d399}
.x{background:none;border:none;color:#6f93ad;cursor:pointer;padding:4px;flex:none}
.btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.btn{border:1px solid rgba(143,195,230,.3);background:rgba(255,255,255,.07);color:#e8f6ff;border-radius:12px;padding:11px 10px;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;font-family:inherit}
.btn.main{background:linear-gradient(135deg,#fdba74,#fb923c 55%,#f97316);border-color:#fb923c;color:#1b1206;box-shadow:0 5px 14px rgba(249,115,22,.32)}
.btn.sm{padding:8px 12px}
.f{display:block;margin-bottom:9px}
.f span{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#8fc3e6;font-weight:700;margin-bottom:3px}
.f input[type=text],.f input[type=date],.f select{width:100%;padding:11px 12px;border-radius:12px;border:1px solid rgba(148,190,230,.25);background:#08172a;color:#e8f6ff;font-size:15px;font-family:inherit;color-scheme:dark;outline:none;transition:border-color .15s,box-shadow .15s}
.f input:focus,.f select:focus{border-color:#38bdf8;box-shadow:0 0 0 3px rgba(56,189,248,.2)}
.chk{display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:14px}
.err{color:#f87171;font-size:13px;margin:4px 0 8px}
.msg{padding:14px;border-radius:12px;background:rgba(255,255,255,.05);font-size:14px;line-height:1.5}
.empty{color:#8fc3e6;font-size:13px;padding:8px 0}
.grid2{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.fsplit{display:grid;grid-template-columns:1fr;gap:12px}
.fl,.fr{min-width:0}
@container (min-width:900px){.fsplit{grid-template-columns:3fr 2fr;gap:18px;align-items:start}.fbtns{grid-template-columns:1fr}.btns.desk{display:grid}.madd{display:none}}
.btns.desk{display:none}.madd{display:block}
.split{display:grid;grid-template-columns:1fr;gap:12px}
.pane-l,.pane-r{min-width:0}
@media(min-width:720px){.w{padding:20px}.big{font-size:42px}}
@container (min-width:560px){.w{padding:22px}.big{font-size:46px}.grid2{grid-template-columns:repeat(3,1fr)}.btns{grid-template-columns:repeat(4,1fr)}.hero{padding:22px}}
@container (min-width:900px){.w{padding:18px 26px 26px}.head{margin-top:-10px;margin-bottom:4px}.carimg{height:230px;max-width:100%;width:auto}.side{width:50%;flex:0 0 50%;margin:-2px 0 -100px 0}.big{font-size:52px}.split{grid-template-columns:1fr 1fr;gap:18px;align-items:start}.pane-l .grid2{grid-template-columns:repeat(4,1fr)}.pane-r .btns{grid-template-columns:1fr 1fr}}
@media(min-width:720px){ha-card{display:flex;flex-direction:column;height:calc(100dvh - 110px);max-height:calc(100dvh - 110px);overflow:hidden}.w{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}}
`;

  class IgorAutoCard extends HTMLElement {
    constructor() {
      super();
      this._r = this.attachShadow({ mode: 'open' });
      this._hist = false;
      this._popH = () => this._onPop();
      window.addEventListener('popstate', this._popH);
      this._s = { tab: 'home', form: null, items: [], ready: false, mk: 'Tutti', err: '', car: ls.get('iac_car', null) };
      this._r.addEventListener('click', e => this._click(e));
      this._r.addEventListener('change', e => { if (e.target && e.target.id === 'tcol') { const th = this._th(); th.bg = e.target.value; ls.set('iac_theme', th); this._render(); } });
      this._r.addEventListener('input', e => this._calc(e));
      { let sw = null;
        this._r.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-sw]'); if (!b) return; const row = b.closest('.row'); let tr = null; if (row) { row.style.isolation = 'isolate'; row.style.position = row.style.position || 'relative'; tr = document.createElement('div'); tr.style.cssText = 'position:absolute;top:0;bottom:0;right:0;width:0;border-radius:14px;background:linear-gradient(270deg,#ef4444,rgba(248,113,113,.55));z-index:-1;pointer-events:none'; row.insertBefore(tr, row.firstChild); } b.style.transition = 'none'; b.style.zIndex = '2'; sw = { b, tr, row, x: e.clientX, u: b.dataset.u, dx: 0, th: row ? Math.max(90, row.offsetWidth * 0.55) : 90 }; try { b.setPointerCapture(e.pointerId); } catch (_) {} });
        this._r.addEventListener('pointermove', e => { if (!sw) return; sw.dx = Math.min(0, e.clientX - sw.x); sw.b.style.transform = 'translateX(' + sw.dx + 'px)' + (sw.dx < -sw.th ? ' scale(1.12)' : ''); sw.b.style.background = '#fff'; sw.b.style.color = '#dc2626'; sw.b.style.borderColor = '#fff'; sw.b.style.boxShadow = '0 2px 8px rgba(0,0,0,.35)'; if (sw.tr) { sw.tr.style.width = (-sw.dx + 56) + 'px'; sw.tr.style.background = sw.dx < -sw.th ? '#ef4444' : 'linear-gradient(270deg,#ef4444,rgba(248,113,113,.55))'; } });
        const end = async () => { if (!sw) return; const { b, tr, row, dx, u, th } = sw; sw = null; b.style.background = ''; b.style.color = ''; b.style.borderColor = ''; b.style.boxShadow = ''; if (dx < -th && await this._ask('Eliminare questa voce?')) { if (tr && row) { tr.style.transition = 'width .15s'; tr.style.width = row.offsetWidth + 'px'; } b.style.transform = ''; this._del(u, true).then(() => { if (tr) tr.remove(); }, () => { if (tr) tr.remove(); }); } else { b.style.transition = 'transform .2s'; b.style.transform = ''; if (tr) { tr.style.transition = 'width .2s'; tr.style.width = '0'; setTimeout(() => tr.remove(), 220); } } };
        this._r.addEventListener('pointerup', end); this._r.addEventListener('pointercancel', end); }
    }
    setConfig(c) {
      this._c = Object.assign({ calendar: 'calendar.auto', title: 'Auto' }, c || {});
      this._render();
    }
    getCardSize() { return 8; }
    getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }
    static getStubConfig() { return {}; }
    set hass(h) {
      this._hass = h;
      const has = !!(this._c && h.states[this._c.calendar]);
      if (has && !this._unsub && !this._subbing) this._sub();
      if (has !== this._has) { this._has = has; this._render(); }
    }
    disconnectedCallback() { this._stop(); window.removeEventListener('popstate', this._popH); }
    _addBtns() { return ['fuel', 'maint', 'due', 'exp'].map(k => '<button class="btn' + (k === 'fuel' ? ' main' : '') + '" data-a="open" data-v="' + k + '"><ha-icon icon="' + TYPES[k].i + '"></ha-icon>' + TYPES[k].n + '</button>').join(''); }
    _openForm(f) { if (!this._s.form && !this._hist) { history.pushState({ iacForm: 1 }, ''); this._hist = true; } this._s.form = f; this._render(); }
    _closeForm() { if (this._hist) { this._hist = false; history.back(); } this._s.form = null; this._render(); if (this._pending) { this._pending = false; this._sub(); } }
    _onPop() { if (!this._hist) return; this._hist = false; if (this._s.form) { this._s.form = null; this._s.tab = 'home'; this._render(); if (this._pending) { this._pending = false; this._sub(); } } }
    _stop() { if (this._unsub) { try { this._unsub(); } catch (_) { /* ignore */ } this._unsub = null; } }

    async _sub() {
      this._stop();
      const h = this._hass;
      if (!h || !this._c || !h.states[this._c.calendar]) return;
      this._subbing = true;
      try {
        this._unsub = await h.connection.subscribeMessage(
          m => this._got((m && m.events) || []),
          { type: 'calendar/event/subscribe', entity_id: this._c.calendar, start: '2015-01-01T00:00:00Z', end: '2040-01-01T00:00:00Z' });
        this._s.err = '';
      } catch (e) {
        this._s.err = 'Impossibile leggere il calendario: ' + ((e && e.message) || e);
        this._render();
      }
      this._subbing = false;
    }
    _got(evs) {
      const out = [];
      evs.forEach(e => {
        let d;
        try { d = JSON.parse(e.description || ''); } catch (_) { return; }
        if (!d || !TYPES[d.t]) return;
        d.uid = e.uid;
        if (d.t === 'maint' && d.kind === 'Tagliando' && !d.parts && d.note) {
          const MP = { 'olio': 'Olio', 'f.olio': 'Filtro olio', 'f.aria': 'Filtro aria', 'f.abitacolo': 'Filtro abitacolo', 'f.carburante': 'Filtro carburante' };
          const tk = String(d.note).split(',').map(z => z.trim()), ok = tk.filter(z => MP[z.toLowerCase()]);
          if (ok.length && ok.length === tk.length) { d.parts = ok.map(z => MP[z.toLowerCase()]); d.note = ''; }
        }
        d.date = String(e.start).slice(0, 10);
        out.push(d);
      });
      out.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : String(b.uid || '').localeCompare(String(a.uid || '')));
      this._s.items = out;
      this._s.ready = true;
      this._xlSchedule();
      if (this._s.form) this._pending = true; else this._render();
    }

    async _exportXl() {
      const btn = this._r.querySelector('[data-a="export"]');
      if (btn) btn.disabled = true;
      try {
        await this._xlSend();
        const tok = this._hass.auth && this._hass.auth.data && this._hass.auth.data.access_token;
        const res = await fetch('/api/auto_card/export', { headers: { Authorization: 'Bearer ' + tok } });
        if (!res.ok) throw new Error(res.status === 404 ? 'file non ancora creato' : 'HTTP ' + res.status);
        const url = URL.createObjectURL(await res.blob());
        const a = document.createElement('a');
        a.href = url; a.download = 'Auto.xlsx';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      } catch (e) {
        this._s.xl = { ok: false, at: new Date(), msg: 'esportazione non riuscita: ' + (e && e.message ? e.message : e) };
        const el = this._r.querySelector('[data-xl]');
        if (el) { el.textContent = this._xlText(); el.style.color = '#f87171'; }
      } finally {
        if (btn) btn.disabled = false;
      }
    }
    _xlText() {
      const x = this._s.xl;
      if (!x) return 'Excel: in attesa di sincronizzazione…';
      if (x.ok) return 'Excel aggiornato alle ' + pad(x.at.getHours()) + ':' + pad(x.at.getMinutes()) + (x.n != null ? ' · ' + x.n + ' righe' : '');
      return 'Excel NON aggiornato: ' + x.msg;
    }
    _xlSchedule() {
      const sig = JSON.stringify(this._s.items);
      if (sig === this._xlSig) return;
      this._xlSig = sig;
      clearTimeout(this._xlT);
      this._xlT = setTimeout(() => this._xlSend(), 1500);
    }
    async _xlSend() {
      const items = this._s.items;
      if (!this._hass || !this._s.ready || !items.length) return;
      try {
        const r = await this._hass.callApi('POST', 'auto_card/sync', { items });
        this._s.xl = { ok: true, at: new Date(), n: r && r.righe };
      } catch (e) {
        const sc = e && e.status_code;
        const msg = sc === 404 ? 'integrazione auto_card non attiva (aggiungi auto_card: in configuration.yaml e riavvia)' : ((e && (e.message || e.error || (e.body && e.body.message))) || (sc ? 'HTTP ' + sc : String(e)));
        this._s.xl = { ok: false, at: new Date(), msg };
      }
      const el = this._r.querySelector('[data-xl]');
      if (el) { el.textContent = this._xlText(); el.style.color = this._s.xl.ok ? '' : '#f87171'; }
    }

    _cars() {
      const set = new Set();
      this._s.items.forEach(x => { if (x.car) set.add(x.car); });
      const nz = v => String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
      const pr = (this._c.first || ['S-Max']).map(nz);
      const rank = c => { const i = pr.indexOf(nz(c)); return i < 0 ? 999 : i; };
      return [...set].sort((a, b) => rank(a) - rank(b));
    }
    _chart(car) {
      const today = ymd(new Date());
      const mode = this._s.chart || 'month';
      const it = this._s.items.filter(x => x.car === car && x.date <= today);
      const fuel = it.filter(x => x.t === 'fuel' && x.km && x.l).sort((a, b) => a.km - b.km);
      const keyOf = d => mode === 'year' ? d.slice(0, 4) : d.slice(0, 7);
      const keys = [];
      if (mode === 'year') {
        const ys = it.map(x => +x.date.slice(0, 4));
        const y0 = ys.length ? Math.min(...ys) : +today.slice(0, 4);
        for (let y = y0; y <= +today.slice(0, 4); y++) keys.push(String(y));
      } else {
        const d = parseYmd(today); d.setDate(1);
        for (let i = 11; i >= 0; i--) keys.push(ymd(new Date(d.getFullYear(), d.getMonth() - i, 1)).slice(0, 7));
      }
      const agg = {};
      keys.forEach(k => { agg[k] = { eur: 0, l: 0, km: null, cons: null }; });
      it.forEach(x => { const k = keyOf(x.date); if (agg[k] && x.t === 'fuel' && x.eur) agg[k].eur += x.eur; });
      fuel.forEach(f => { const k = keyOf(f.date); if (agg[k]) { agg[k].l += f.l; agg[k].km = f.km; } });
      let lastKm = null;
      keys.forEach(k => { const a = agg[k]; if (a.km != null) { if (lastKm != null && a.km > lastKm && a.l > 0) a.cons = a.l * 100 / (a.km - lastKm); lastKm = a.km; } });
      const W = 640, H = 240, pl = 48, pr = 52, pt = 18, pb = 30;
      const w = W - pl - pr, h = H - pt - pb;
      const maxE = Math.max(1, ...keys.map(k => agg[k].eur)) * 1.15;
      const cv = keys.map(k => agg[k].cons).filter(v => v != null);
      let minC = cv.length ? Math.min(...cv) * 0.9 : 0;
      let maxC = cv.length ? Math.max(...cv) * 1.1 : 1;
      if (maxC <= minC) maxC = minC + 1;
      const slot = w / keys.length, bw = slot * 0.5;
      const xm = i => pl + slot * i + slot / 2;
      const yE = v => pt + h - v / maxE * h;
      const yC = v => pt + h - (v - minC) / (maxC - minC) * h;
      let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" xmlns="http://www.w3.org/2000/svg" style="display:block">';
      for (let t = 0; t <= 4; t++) {
        const v = maxE / 1.15 * t / 4, y = yE(v);
        svg += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#ffffff22"/>';
        svg += '<text x="' + (pl - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11" fill="#fb923c">' + Math.round(v) + '€</text>';
        const vc = minC + (maxC - minC) * t / 4;
        svg += '<text x="' + (W - pr + 6) + '" y="' + (yC(vc) + 4) + '" font-size="11" fill="#5eead4">' + fN(vc, 1) + '</text>';
      }
      keys.forEach((k, i) => {
        const a = agg[k];
        if (a.eur > 0) {
          const y = yE(a.eur);
          svg += '<rect x="' + (xm(i) - bw / 2) + '" y="' + y + '" width="' + bw + '" height="' + (pt + h - y) + '" rx="3" fill="url(#gC)"><title>Costo ' + fEur(a.eur) + '</title></rect>';
        }
      });
      let seg = [];
      const segs = [];
      keys.forEach((k, i) => {
        const c = agg[k].cons;
        if (c == null) { if (seg.length) segs.push(seg); seg = []; }
        else seg.push([xm(i), yC(c), c]);
      });
      if (seg.length) segs.push(seg);
      segs.forEach(s => {
        if (s.length > 1) svg += '<polyline points="' + s.map(p => p[0] + ',' + p[1]).join(' ') + '" fill="none" stroke="#5eead4" stroke-width="2.5" stroke-linejoin="round"/>';
        s.forEach(p => {
          svg += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#5eead4"><title>Consumo ' + fN(p[2], 1) + ' L/100 km</title></circle>';
          svg += '<text x="' + p[0] + '" y="' + (p[1] - 8) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#5eead4">' + fN(p[2], 1) + '</text>';
        });
      });
      keys.forEach((k, i) => {
        const lab = mode === 'year' ? k : parseYmd(k + '-01').toLocaleDateString('it-IT', { month: 'short' });
        svg += '<text x="' + xm(i) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#cfe0f5">' + lab + '</text>';
      });
      svg += '<defs><linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdba74"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs></svg>';
      const btn = (v, t) => '<button class="chip" style="font-size:11px;padding:4px 9px;' + (mode === v ? 'background:#fb923c;color:#1b1206' : '') + '" data-a="chartmode" data-v="' + v + '">' + t + '</button>';
      return '<div class="sec" style="display:flex;align-items:center;gap:8px">Consumo e costo<span style="margin-left:auto;display:flex;gap:6px">' + btn('month', 'Mensile') + btn('year', 'Annuale') + '</span></div>' +
        '<div class="empty" style="font-size:11px;margin-bottom:6px">Barre arancio: costo rifornimenti (€) · Linea verde: consumo medio L/100 km (stima)</div>' +
        '<div style="padding:6px 2px 0">' + svg + '</div>';
    }
    _stats(car) {
      const it = this._s.items.filter(x => x.car === car);
      const today = ymd(new Date());
      const ym = today.slice(0, 7), yy = today.slice(0, 4);
      let km = 0, kmDate = null;
      it.forEach(x => { if (x.km && x.date <= today && (!kmDate || x.date > kmDate)) { km = x.km; kmDate = x.date; } });
      const fuel = it.filter(x => x.t === 'fuel' && x.km && x.l).sort((a, b) => a.km - b.km);
      let L = 0, K = 0, prev = null, acc = 0;
      fuel.forEach(f => {
        if (prev !== null) {
          acc += f.l;
          if (f.full) { L += acc; K += f.km - prev; acc = 0; prev = f.km; }
        } else if (f.full) { prev = f.km; acc = 0; }
      });
      let cons = null;
      let eurL = 0, lit = 0;
      it.forEach(x => { if (x.t === 'fuel' && x.l && x.eur) { eurL += x.eur; lit += x.l; } });
      const paid = it.filter(x => x.t !== 'km' && x.eur && x.date <= today);
      const sum = p => paid.filter(x => x.date.startsWith(p)).reduce((a, x) => a + x.eur, 0);
      const fc = {};
      { const tk0 = this._tank(car) || 0; let pk = null, pl = 0, acc = 0; fuel.forEach(f => { acc += f.l; const lvl = f.full ? tk0 : (f.lv != null && tk0 ? tk0 * f.lv / 100 : null); if (lvl !== null) { if (pk !== null && f.km > pk) { const used = acc + pl - lvl; if (used > 0) fc[f.uid] = { cons: used / (f.km - pk) * 100, used: used, dist: f.km - pk }; } pk = f.km; pl = lvl; acc = 0; } }); }
      const lf = fuel.slice().reverse().find(f => fc[f.uid]);
      const lastCons = lf ? fc[lf.uid].cons : null;
      { const us = Object.keys(fc).reduce((a, k) => a + fc[k].used, 0), ds = Object.keys(fc).reduce((a, k) => a + fc[k].dist, 0); cons = ds > 0 ? us / ds * 100 : null; }
      const tank = this._tank(car);
      const range = tank && cons ? tank / cons * 100 : null;
      const byDate = (a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.km || 0) - (a.km || 0);
      const tyres = it.filter(x => x.t === 'maint' && x.kind === 'Gomme' && x.date <= today).sort(byDate);
      const tyre = tyres[0] ? { name: String(tyres[0].note || 'Gomme').replace(/^montate\s+/i, ''), date: tyres[0].date, km: tyres[0].km ? Math.max(0, km - tyres[0].km) : null } : null;
      const servs = it.filter(x => x.t === 'maint' && x.kind === 'Tagliando' && x.km && x.date <= today).sort(byDate);
      const serv = servs[0] ? { km: Math.max(0, km - servs[0].km), date: servs[0].date } : null;
      const alerts = [];
      latest(it.filter(x => x.t === 'due'), x => x.kind).forEach(x => {
        let dd = x.date;
        if (x.rep) { for (let i = 0; i < 60 && daysTo(dd, today) < -60; i++) dd = addMonths(dd, x.rep); }
        alerts.push({ t: 'due', title: x.kind, sub: fDate(dd) + (x.rep ? ' · ogni ' + (x.rep % 12 === 0 ? (x.rep / 12) + (x.rep === 12 ? ' anno' : ' anni') : x.rep + ' mesi') : ''), days: daysTo(dd, today), kmLeft: null, uid: x.uid });
      });
      latest(it.filter(x => x.t === 'maint' && (x.nkm || x.ndate)), x => x.kind).forEach(x => {
        alerts.push({
          t: 'maint', title: x.kind, sub: 'Manutenzione', uid: x.uid,
          days: x.ndate ? daysTo(x.ndate, today) : null,
          kmLeft: x.nkm ? x.nkm - km : null,
        });
      });
      alerts.sort((a, b) => (a.days != null ? a.days : 9999) - (b.days != null ? b.days : 9999) || (a.kmLeft != null ? a.kmLeft : 1e9) - (b.kmLeft != null ? b.kmLeft : 1e9));
      return { km, cons, kmL: cons ? 100 / cons : null, eurL: lit ? eurL / lit : null, month: sum(ym), year: sum(yy), alerts, today, it, tyre, serv, fc, tank, range, lastCons, kmDate };
    }
    _maintBody(list, st) {
      const s = this._s;
      const COL = { Tagliando: '#60a5fa', Gomme: '#34d399', Freni: '#f87171', Batteria: '#fbbf24', Cinghia: '#a78bfa', Olio: '#fb923c', Filtri: '#2dd4bf', Altro: '#94a3b8' };
      const ICO = { Tagliando: 'mdi:car-wrench', Gomme: 'mdi:tire', Freni: 'mdi:car-brake-alert', Batteria: 'mdi:car-battery', Cinghia: 'mdi:cog', Olio: 'mdi:oil', Filtri: 'mdi:air-filter', Altro: 'mdi:wrench' };
      const kd = x => x.kind || 'Altro';
      const order = KINDS.maint;
      const kinds = [...new Set(list.map(kd))].sort((a, b) => { const i = order.indexOf(a), j = order.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
      const mk = s.mk === 'Tutti' || kinds.includes(s.mk) ? s.mk : 'Tutti';
      const shown = mk === 'Tutti' ? list : list.filter(x => kd(x) === mk);
      const chips = '<div class="chips">' + ['Tutti'].concat(kinds).map(k => '<button class="chip' + (k === mk ? ' on' : '') + '" data-a="mk" data-v="' + esc(k) + '">' + esc(k) + ' <span style="opacity:.7">' + (k === 'Tutti' ? list.length : list.filter(x => kd(x) === k).length) + '</span></button>').join('') + '</div>';
      const tyreName = x => String(x.note || 'Gomme').replace(/^montate\s+/i, '');
      const gom = st.it.filter(y => y.t === 'maint' && kd(y) === 'Gomme' && y.km).sort((a, b) => a.km - b.km);
      const tk = {};
      gom.forEach((y, i) => { const nx = gom[i + 1], r = Math.max(0, (nx ? nx.km : st.km) - y.km), n = tyreName(y).split(' · ')[0]; tk[n] = (tk[n] || 0) + r; });
      const spent = shown.reduce((a, y) => a + (y.eur || 0), 0);
      let sum = '<div class="lbl" style="margin:2px 0 6px">' + shown.length + ' voci · ' + fEur(spent) + ' spesi</div>';
      if (mk === 'Gomme') {
        const tcol = n => /inver/i.test(n) ? '#60a5fa' : /estiv/i.test(n) ? '#fb923c' : '#34d399';
        const trk = n => /inver/i.test(n) ? 0 : /estiv/i.test(n) ? 1 : 2;
        sum += '<div style="display:flex;gap:8px;margin:0 0 8px">' + Object.keys(tk).sort((a, b) => trk(a) - trk(b)).map(n => { const c = tcol(n); return '<div style="flex:1;min-width:0;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,' + c + ' 14%,transparent);border:1px solid color-mix(in srgb,' + c + ' 55%,transparent)"><div class="lbl" style="color:' + c + '">' + esc(n) + '</div><div style="font-size:22px;font-weight:800;color:' + c + ';margin-top:2px">' + fN(tk[n]) + ' <small style="font-size:12px;opacity:.8">km</small></div></div>'; }).join('') + '</div>';
      }
      const rowM = x => {
        const k = kd(x), c = COL[k] || COL.Altro;
        const same = st.it.filter(y => y.t === 'maint' && kd(y) === k && y.km).sort((a, b) => a.km - b.km);
        const idx = same.indexOf(x);
        let run = null, badge = '';
        if (x.km && idx >= 0 && (k === 'Gomme' || k === 'Tagliando')) {
          const nx = same[idx + 1];
          run = Math.max(0, (nx ? nx.km : st.km) - x.km);
          if (k === 'Gomme') badge = nx ? '<div style="color:#8fc3e6">Smontate</div>' : '<div style="color:#34d399;font-weight:800">MONTATE</div>';
        }
        let title = (k === 'Altro' && x.name) ? x.name + (x.note ? ' · ' + x.note : '') : k + (k === 'Freni' && x.pos ? ' · ' + x.pos : '') + (x.note ? ' · ' + x.note : '');
        let tHtml, rowC = '';
        if (k === 'Gomme') {
          title = tyreName(x);
          const tc = /inver/i.test(title) ? '#60a5fa' : /estiv/i.test(title) ? '#fb923c' : '';
          rowC = tc;
          tHtml = tc ? '<span style="color:' + tc + '">' + esc(title) + '</span>' : esc(title);
        } else tHtml = esc(title);
        let sub = fDate(x.date) + (x.km ? ' · ' + fN(x.km) + ' km' : '');
        if (run != null) sub += ' · ' + fN(run) + ' km percorsi';
        let right = badge + (x.eur ? '<div>' + fEur(x.eur) + '</div>' : '');
        let nextH = '';
        if (k === 'Gomme' && x.swap) nextH += '<div style="margin-top:4px"><span style="font-size:11px;font-weight:700;padding:1px 8px;border-radius:9px;background:rgba(251,191,36,.2);color:#fbbf24">⇄ Gomme invertite</span></div>';
        if (k === 'Tagliando' && x.parts) nextH += '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">' + PARTS.map(p => x.parts.includes(p) ? '<span style="font-size:11px;font-weight:700;padding:1px 7px;border-radius:9px;background:rgba(52,211,153,.2);color:#34d399">✓ ' + p.replace('Filtro ', 'F. ') + '</span>' : '<span style="font-size:11px;padding:1px 7px;border-radius:9px;background:rgba(143,195,230,.08);color:#6b8aa0;text-decoration:line-through">' + p.replace('Filtro ', 'F. ') + '</span>').join('') + '</div>';
        if (x.nkm || x.ndate) nextH += '<div class="s" style="font-weight:600;color:#8fc3e6;margin-top:2px">Prossimo: ' + (x.nkm ? fN(x.nkm) + ' km' : '') + (x.nkm && x.ndate ? ' / ' : '') + (x.ndate ? fDate(x.ndate) : '') + '</div>';
        return '<div class="row"' + (rowC ? ' style="background:color-mix(in srgb,' + rowC + ' 13%,transparent);border:1px solid color-mix(in srgb,' + rowC + ' 45%,transparent);border-radius:14px;padding:8px 10px;margin-bottom:6px"' : '') + '><div class="ico" style="--c:' + (rowC || c) + '"><ha-icon icon="' + (ICO[k] || 'mdi:wrench') + '"></ha-icon></div><div class="rm" data-a="edit" data-u="' + esc(x.uid) + '" style="cursor:pointer"><div class="t">' + tHtml + '</div><div class="s"' + (rowC ? ' style="color:' + rowC + '"' : '') + '>' + esc(sub) + '</div>' + nextH + '</div><div class="rr" style="white-space:nowrap">' + right + '</div><button class="x" data-sw="del" data-u="' + esc(x.uid) + '" style="touch-action:none" title="Trascina a sinistra per eliminare"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button></div>';
      };
      return chips + sum + (shown.map(rowM).join('') || '<div class="empty">Ancora nessuna voce.</div>');
    }
    _ask(msg) {
      return new Promise(res => {
        const o = document.createElement('div');
        o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:99999';
        o.innerHTML = '<div style="background:#12304d;border:1px solid rgba(143,195,230,.35);border-radius:18px;padding:20px;width:min(300px,85vw);color:#fff;text-align:center"><div style="font-size:17px;font-weight:700;margin-bottom:18px">' + esc(msg) + '</div><div style="display:flex;gap:10px"><button data-r="0" style="flex:1;padding:13px;border-radius:12px;border:1.5px solid rgba(143,195,230,.45);background:transparent;color:#fff;font-weight:700;font-size:16px">No</button><button data-r="1" style="flex:1;padding:13px;border-radius:12px;border:none;background:#ef4444;color:#fff;font-weight:700;font-size:16px">Sì</button></div></div>';
        o.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { o.remove(); res(b.dataset.r === '1'); } });
        this._r.appendChild(o);
      });
    }
    _brake(v, force) {
      const i = this._r.querySelector('[name=bpos]'); if (!i) return;
      if (v === 'Anteriori e posteriori') v = 'Tutte';
      const nv = (!force && i.value === v) ? '' : v; i.value = nv;
      this._r.querySelectorAll('[data-a=bpos]').forEach(b => { const on = b.dataset.v === nv; b.style.borderColor = on ? '#fb923c' : 'rgba(143,195,230,.25)'; b.style.background = on ? 'rgba(251,146,60,.18)' : 'rgba(255,255,255,.04)'; });
    }
    _kindUI() {
      const k = this._r.querySelector('[name=kind]'), g = n => this._r.querySelector('[data-g=' + n + ']');
      if (!k) return;
      if (g('tyre')) g('tyre').style.display = k.value === 'Gomme' ? '' : 'none';
      if (g('parts')) g('parts').style.display = k.value === 'Tagliando' ? '' : 'none';
      if (g('altro')) g('altro').style.display = k.value === 'Altro' ? '' : 'none';
      if (g('brake')) g('brake').style.display = k.value === 'Freni' ? '' : 'none';
    }
    _tank(car) {
      const m = Object.assign({ smax: 63 }, (this._c && this._c.tanks) || {});
      const nz = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const k = nz(car);
      const key = k ? Object.keys(m).find(x => k.includes(nz(x))) : null;
      return key ? m[key] : null;
    }
    _statBody(st) {
      const it = st.it, today = st.today;
      const Y = today.slice(0, 4), M = today.slice(0, 7), PY = String(+Y - 1), PM = addMonths(today, -1).slice(0, 7);
      const fuel = it.filter(x => x.t === 'fuel' && x.l && x.date <= today);
      const paid = it.filter(x => x.t !== 'km' && x.eur && x.date <= today);
      const odo = it.filter(x => x.km && x.date <= today).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.km - b.km);
      const inP = (x, p) => x.date.startsWith(p);
      const sum = (arr, f) => arr.reduce((t, x) => t + (f(x) || 0), 0);
      const kmIn = p => { const inr = odo.filter(x => inP(x, p)); if (!inr.length) return 0; const bef = odo.filter(x => x.date < p).pop(); const endK = Math.max.apply(null, inr.map(x => x.km)); const startK = bef ? bef.km : Math.min.apply(null, inr.map(x => x.km)); return Math.max(0, endK - startK); };
      const T = (l, v, s, c) => '<div class="tile"><div class="lbl">' + l + '</div><div class="v"' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>';
      const G = t => '<div class="grid2">' + t + '</div>';
      const H = (t, c) => '<div class="sec" style="color:' + c + '">' + t + '</div>';
      const per = f => T('Totale', f(null), '', null) + T('Quest\'anno', f(Y), Y, null) + T('Questo mese', f(M), '', null) + T('Anno precedente', f(PY), PY, null) + T('Mese precedente', f(PM), '', null);
      let h = '';
      h += H('Rifornimenti', '#fb923c') + G(per(p => String(p ? fuel.filter(x => inP(x, p)).length : fuel.length)));
      h += H('Carburante', '#fb923c') + G(per(p => fN(sum(p ? fuel.filter(x => inP(x, p)) : fuel, x => x.l), 1) + ' L') + (fuel.length ? T('Rifornimento minimo', fN(Math.min.apply(null, fuel.map(x => x.l)), 2) + ' L', '', '#34d399') + T('Rifornimento massimo', fN(Math.max.apply(null, fuel.map(x => x.l)), 2) + ' L', '', '#f87171') : ''));
      h += H('Costi', '#f87171') + G(per(p => fEur(sum(p ? paid.filter(x => inP(x, p)) : paid, x => x.eur))));
      const fe = fuel.filter(x => x.eur), pr = fuel.filter(x => x.eur).map(x => x.eur / x.l);
      if (fe.length) h += G(T('Più conveniente', fEur(Math.min.apply(null, fe.map(x => x.eur))), 'rifornimento', '#34d399') + T('Meno conveniente', fEur(Math.max.apply(null, fe.map(x => x.eur))), 'rifornimento', '#f87171') + T('Prezzo migliore', fN(Math.min.apply(null, pr), 3) + ' €/L', '', '#34d399') + T('Prezzo peggiore', fN(Math.max.apply(null, pr), 3) + ' €/L', '', '#f87171'));
      const totKm = odo.length ? odo[odo.length - 1].km - odo[0].km : 0;
      const days = odo.length > 1 ? Math.max(1, daysTo(odo[odo.length - 1].date, odo[0].date) + 1) : 0;
      if (totKm > 0) h += G(T('Costo medio chilometrico', fN(sum(paid, x => x.eur) / totKm, 3) + ' €/km', '', '#38bdf8') + T('Costo carburante/km', fN(sum(fuel, x => x.eur) / totKm, 3) + ' €/km', '', null));
      h += H('Distanza', '#38bdf8') + G(per(p => fN(p ? kmIn(p) : totKm) + ' km'));
      if (days > 0) h += G(T('Km medi giornalieri', fN(totKm / days, 1) + ' km', '', '#38bdf8') + T('Km medi mensili', fN(totKm / days * 30.4375, 1) + ' km', '', '#38bdf8'));
      const cv = Object.keys(st.fc || {}).map(k => st.fc[k].cons);
      h += H('Consumi', '#34d399') + G(T('Consumo medio', st.cons ? fN(st.cons, 2) + ' L/100' : '–', st.kmL ? fN(st.kmL, 1) + ' km/L' : '', null) + T('Ultimo consumo', st.lastCons ? fN(st.lastCons, 2) + ' L/100' : '–', '', null) + (cv.length ? T('Miglior consumo', fN(Math.min.apply(null, cv), 2) + ' L/100', '', '#34d399') + T('Peggior consumo', fN(Math.max.apply(null, cv), 2) + ' L/100', '', '#f87171') : ''));
      return h;
    }
    _fuelTiles(st) {
      let h = '';
      { const cm = st.today.slice(0, 7), pm = addMonths(st.today, -1).slice(0, 7); const ff = st.it.filter(x => x.t === 'fuel' && x.l && x.date <= st.today); const sm = p => ff.filter(x => x.date.startsWith(p)); const a = sm(cm), b = sm(pm); const la = a.reduce((t, x) => t + x.l, 0), lb = b.reduce((t, x) => t + x.l, 0);
        h += '<div class="tile"><div class="lbl">Litri del mese</div><div class="v">' + fN(la, 1) + ' L</div><div class="s">' + a.length + (a.length === 1 ? ' rifornimento' : ' rifornimenti') + ' · mese scorso ' + fN(lb, 1) + ' L</div></div>'; }
      if (st.range) h += '<div class="tile"><div class="lbl">Autonomia</div><div class="v">≈ ' + fN(st.range) + ' km</div><div class="s">serbatoio ' + st.tank + ' L pieno</div></div>';
      if (st.lastCons) h += '<div class="tile"><div class="lbl">Ultimo consumo</div><div class="v">' + fN(st.lastCons, 1) + ' L/100</div><div class="s">ultimo rifornimento</div></div>';
      return h;
    }
    _calc(e) {
      const t = e.target;
      if (t && t.name === 'kind') this._kindUI();
      if (t && t.name === 'full') { const g = this._r.querySelector('[data-g=lvl]'); if (g) g.style.display = t.checked ? 'none' : ''; }
      if (t && ['lvr', 'lvw', 'l'].includes(t.name)) { const lvi = this._r.querySelector('[data-lvinfo]'), r = this._r.querySelector('[name=lvr]'), w = this._r.querySelector('[name=lvw]'), tk = this._tank(this._s.car); if (lvi && r) { const pc = Number(r.value); lvi.style.color = pc <= 20 ? '#f87171' : pc <= 50 ? '#fbbf24' : '#34d399'; lvi.textContent = pc + '%' + (tk ? ' (' + (Math.round(tk * pc) / 100).toFixed(1).replace('.', ',') + ' L di ' + tk + ' L' + (w && w.value === 'prima' ? ', prima del rifornimento' : ', dopo') + ')' : ''); } }
      if (!t || !t.name || !['l', 'p', 'eur'].includes(t.name)) return;
      const g = n => this._r.querySelector('[name=' + n + ']');
      const v = n => { const el = g(n); return el ? toNum(el.value) : null; };
      const set = (n, val, d) => { const el = g(n); if (el && val != null && isFinite(val)) el.value = String(Math.round(val * Math.pow(10, d)) / Math.pow(10, d)).replace('.', ','); };
      const l = v('l'), p = v('p'), eur = v('eur');
      if (t.name === 'eur') { if (eur != null && l) set('p', eur / l, 3); else if (eur != null && p) set('l', eur / p, 2); }
      else if (l != null && p != null) set('eur', l * p, 2);
      else if (t.name === 'l' && l && eur != null) set('p', eur / l, 3);
      else if (t.name === 'p' && p && eur != null) set('l', eur / p, 2);
      const info = this._r.querySelector('[data-info]');
      if (info) { const tk = this._tank(this._s.car), L = v('l'); info.textContent = tk ? ('Serbatoio ' + tk + ' L' + (L ? ' · ' + Math.round(L / tk * 100) + '% riempito' + (L > tk ? ' ⚠️ supera la capacità' : '') : '')) : ''; }
    }
    _img(car) {
      const m = Object.assign({ smax: '/local/foto-pkg/ford-s-max.png', bmax: '/local/foto-pkg/ford-b-max2.png' }, (this._c && this._c.images) || {});
      const nz = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const k = nz(car);
      const key = k ? Object.keys(m).find(x => k.includes(nz(x))) : null;
      return key ? m[key] : null;
    }
    _extraTiles(st) {
      let h = '';
      if (st.tyre) {
        const t = st.tyre;
        h += '<div class="tile"><div class="lbl">Gomme montate</div><div class="v">' + esc(t.name) + '</div><div class="s">dal ' + fDate(t.date) + (t.km != null ? ' · ' + fN(t.km) + ' km' : '') + '</div></div>';
      }
      if (st.serv) {
        h += '<div class="tile"><div class="lbl">Dal tagliando</div><div class="v">' + fN(st.serv.km) + ' km</div><div class="s">ultimo ' + fDate(st.serv.date) + '</div></div>';
      }
      return h;
    }
    _level(a) {
      if ((a.days != null && a.days < 0) || (a.kmLeft != null && a.kmLeft < 0)) return 'red';
      if ((a.days != null && a.days <= 30) || (a.kmLeft != null && a.kmLeft <= 1500)) return 'org';
      return 'grn';
    }
    _alertText(a) {
      const p = [];
      if (a.days != null) p.push(a.days < 0 ? 'scaduta da ' + (-a.days) + ' g' : a.days === 0 ? 'oggi' : 'tra ' + a.days + ' g');
      if (a.kmLeft != null) p.push(a.kmLeft < 0 ? 'oltre di ' + fN(-a.kmLeft) + ' km' : 'tra ' + fN(a.kmLeft) + ' km');
      return p.join(' · ');
    }

    _th() { const t = ls.get('iac_theme', {}); return t && typeof t === 'object' ? t : {}; }
    _fg(hex) { const n = parseInt(hex.slice(1), 16); const r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#10243a' : '#e8f6ff'; }
    _tpanel() {
      const th = this._th();
      const dark = th.mode !== 'light';
      return '<div class="tpanel"><div class="sec">Aspetto</div>' +
        '<div class="chips"><button class="chip' + (dark ? ' on' : '') + '" data-a="tmode" data-v="dark">Scuro</button>' +
        '<button class="chip' + (!dark ? ' on' : '') + '" data-a="tmode" data-v="light">Chiaro</button></div>' +
        '<div class="chk">Colore sfondo <input type="color" id="tcol" value="' + (th.bg || (dark ? '#0e2640' : '#f4f8fc')) + '"> ' +
        '<button class="chip" data-a="tmode" data-v="reset">Predefinito</button></div></div>';
    }
    _click(e) {
      const t = e.target.closest('[data-a]');
      if (!t) return;
      const s = this._s, a = t.dataset.a, v = t.dataset.v;
      if (a === 'export') { this._exportXl(); return; }
      if (a === 'tpanel') { s.tpanel = !s.tpanel; this._render(); return; }
      if (a === 'tmode') { const th = this._th(); if (v === 'reset') delete th.bg; else th.mode = v; ls.set('iac_theme', th); this._render(); return; }
      if (a === 'tab') { s.tab = v; this._render(); }
      else if (a === 'mk') { s.mk = v; this._render(); }
      else if (a === 'car') { s.car = v; ls.set('iac_car', v); this._render(); }
      else if (a === 'chartmode') { this._s.chart = v; this._render(); }
      else if (a === 'fmode') { this._s.fmode = v; this._render(); }
      else if (a === 'swcar') { const cl = this._cars(); if (cl.length > 1) { const i = cl.indexOf(s.car); s.car = cl[(i + 1) % cl.length]; ls.set('iac_car', s.car); this._render(); } }
      else if (a === 'open') { s.addPop = false; this._openForm({ type: v, err: '' }); }
      else if (a === 'addpop') { s.addPop = !s.addPop; this._render(); }
      else if (a === 'alert') { s.alertUid = v === undefined ? t.dataset.u : v; this._render(); }
      else if (a === 'alertclose') { s.alertUid = null; this._render(); }
      else if (a === 'alertdone') { const u = s.alertUid; s.alertUid = null; const d = new Date(); const oggi = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); const it = (this._s.items || []).find(i => i.uid === u); const nuova = it && it.rep ? addMonths(oggi, it.rep) : oggi; this._edit(u, { date: nuova }); }
      else if (a === 'gototab') { s.tab = v; s.form = null; s.addPop = false; this._render(); }
      else if (a === 'close') { this._closeForm(); }
      else if (a === 'save') this._save();
      else if (a === 'del') this._del(t.dataset.u);
      else if (a === 'edit') this._edit(t.dataset.u);
      else if (a === 'bpos') this._brake(v);
      else if (a === 'setup') { history.pushState(null, '', '/config/integrations/dashboard'); window.dispatchEvent(new CustomEvent('location-changed')); }
    }
    _edit(uid, ov) {
      const x = (this._s.items || []).find(i => i.uid === uid);
      if (!x || !TYPES[x.t] || x.t === 'km' && !x.km) return;
      this._openForm({ type: x.t, err: '', edit: x });
      const nm = v => v == null ? '' : String(Math.round(v * 1000) / 1000).replace('.', ',');
      const set = (n, v) => { const el = this._r.querySelector('[name=' + n + ']'); if (el && v != null) { if (el.type === 'checkbox') el.checked = !!v; else el.value = v; } };
      set('date', (ov && ov.date) || x.date); set('km', nm(x.km)); set('l', nm(x.l)); set('eur', nm(x.eur)); set('note', x.note || ''); set('kind', x.kind);
      if (x.l && x.eur) set('p', nm(x.eur / x.l));
      if (x.t === 'fuel') { set('full', x.full); if (x.lv != null) { set('lvon', true); set('lvr', x.lv); set('lvw', 'dopo'); } }
      if (x.t === 'maint' && x.nkm && x.km) set('nkm', nm(x.nkm - x.km));
      if (x.t === 'maint') { set('cname', x.name || ''); if (x.pos) this._brake(x.pos, true); set('swap', !!x.swap); PARTS.forEach((p, i) => set('pt' + i, !!(x.parts && x.parts.includes(p)))); this._kindUI(); }
      if (x.t === 'due') set('rep', x.rep ? nm(x.rep) : '');
      const fu = this._r.querySelector('[name=full]'); if (fu) this._calc({ target: fu });
      const l = this._r.querySelector('[name=l]'); if (l) this._calc({ target: l });
    }
    async _del(uid, skip) {
      if (!uid || (!skip && !window.confirm('Eliminare questa voce?'))) return;
      try {
        await this._hass.callWS({ type: 'calendar/event/delete', entity_id: this._c.calendar, uid });
        await this._sub();
      } catch (e) { window.alert('Impossibile eliminare: ' + ((e && e.message) || e)); }
    }
    async _save() {
      const s = this._s, f = s.form;
      const val = n => { const el = this._r.querySelector('[name=' + n + ']'); return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : ''; };
      const today = ymd(new Date());
      const type = f.type === 'addcar' ? 'km' : f.type;
      const car = f.type === 'addcar' ? val('name') : s.car;
      const date = val('date') || today;
      const km = toNum(val('km')), eur = toNum(val('eur'));
      const d = { t: type, car };
      let err = '';
      if (!car) err = 'Scrivi il nome dell\'auto.';
      if (f.type === 'addcar' || type === 'km') { if (km == null) err = 'Inserisci i km.'; d.km = km; }
      if (type === 'fuel') {
        const l = toNum(val('l'));
        if (km == null || l == null || eur == null) err = 'Servono km, litri e importo.';
        Object.assign(d, { km, l, eur, full: !!val('full'), note: val('note') });
        { const tk = this._tank(car); if (!d.full && val('lvon') && tk) { let p = toNum(val('lvr')) || 0; if (val('lvw') === 'prima') p += l / tk * 100; p = Math.max(0, Math.min(100, Math.round(p))); d.lv = p; } }
      }
      if (type === 'maint') {
        const dk = toNum(val('nkm')), dm = toNum(val('nmesi'));
        Object.assign(d, { kind: val('kind'), km, eur, note: val('note') });
        if (dk != null && km != null) d.nkm = km + dk;
        if (d.kind === 'Tagliando') d.parts = PARTS.filter((p, i) => val('pt' + i));
        if (d.kind === 'Gomme' && val('swap')) d.swap = true;
        if (d.kind === 'Freni') { d.pos = val('bpos'); }
        if (d.kind === 'Altro') { const nm = val('cname'); if (nm) d.name = nm; }
        { const ty = val('tyre'); if (d.kind === 'Gomme' && ty) d.note = 'Montate ' + ty + (d.note ? ' · ' + d.note : ''); }
        if (dm != null) d.ndate = addMonths(date, Math.round(dm));
        if (dk != null && km == null) err = 'Per il prossimo intervento in km serve il km attuale.';
      }
      if (type === 'due') {
        if (!val('date')) err = 'Inserisci la data di scadenza.';
        Object.assign(d, { kind: val('kind'), eur, note: val('note') });
        { const rp = toNum(val('rep')); if (rp) d.rep = Math.round(rp); }
      }
      if (type === 'exp') {
        if (eur == null) err = 'Inserisci l\'importo.';
        Object.assign(d, { kind: val('kind'), km, eur, note: val('note') });
      }
      if (err) { f.err = err; this._render(); return; }
      if (type === 'km' && !f.edit && km != null && km === this._stats(car).km) { s.form = null; this._render(); return; }
      const label = f.type === 'addcar' ? 'Auto aggiunta' : TYPES[type].n + (d.kind ? ' · ' + d.kind : '') + (eur != null ? ' · ' + fEur(eur) : '');
      const correction = type === 'km' && !f.edit ? s.items.filter(x => x.t === 'km' && x.car === car && x.date === date).sort((a, b) => String(b.uid || '').localeCompare(String(a.uid || '')))[0] : null;
      const edit = f.edit || correction;
      try {
        if (edit) {
          if (type === 'maint' && d.ndate === undefined && edit.ndate) d.ndate = edit.ndate;
          await this._hass.callWS({ type: 'calendar/event/update', entity_id: this._c.calendar, uid: edit.uid, event: { summary: '[' + car + '] ' + label, dtstart: date, dtend: addDays(date, 1), description: JSON.stringify(d) } });
          s.form = null; this._pending = false;
          setTimeout(() => this._sub(), 500);
          return;
        }
        await this._hass.callService('calendar', 'create_event', {
          entity_id: this._c.calendar, summary: '[' + car + '] ' + label,
          description: JSON.stringify(d), start_date: date, end_date: addDays(date, 1),
        });
        if (f.type === 'addcar') { s.car = car; ls.set('iac_car', car); }
        s.form = null; this._pending = false;
        setTimeout(() => this._sub(), 500);
      } catch (e) { f.err = 'Salvataggio non riuscito: ' + ((e && e.message) || e); this._render(); }
    }

    _formHtml(car, st) {
      const f = this._s.form, today = ymd(new Date());
      const inp = (l, n, ph, val, extra) => '<label class="f"><span>' + l + '</span><input name="' + n + '" type="text" placeholder="' + esc(ph || '') + '" value="' + esc(val == null ? '' : val) + '" ' + (extra || '') + '></label>';
      const dec = (l, n, ph, val) => inp(l, n, ph, val, 'inputmode="decimal"');
      const dt = (l, n, val) => '<label class="f"><span>' + l + '</span><div style="position:relative;width:100%;overflow:hidden"><input name="' + n + '" type="date" value="' + val + '" onclick="try{this.showPicker()}catch(e){}" style="width:100%;min-width:0;max-width:100%;box-sizing:border-box;display:block;text-align:left;-webkit-appearance:none;appearance:none;padding-right:44px"><ha-icon icon="mdi:calendar" style="position:absolute;right:14px;top:50%;transform:translateY(-50%);pointer-events:none;color:#fff;--mdc-icon-size:22px"></ha-icon></div></label>';
      const sel = (l, n, arr) => '<label class="f"><span>' + l + '</span><select name="' + n + '">' + arr.map(x => '<option>' + esc(x) + '</option>').join('') + '</select></label>';
      const kmv = st && st.km ? st.km : '';
      let h = '';
      if (f.type === 'addcar') h = inp('Nome auto', 'name', 'Es. Panda') + dec('Km attuali', 'km', '0') + dt('Data', 'date', today);
      else if (f.type === 'km') h = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + inp('Km attuali', 'km', '', kmv, 'inputmode="numeric"') + dt('Data', 'date', today) + '</div>';
      else if (f.type === 'fuel') h = dt('Data', 'date', today) + dec('Km', 'km', '', kmv) + dec('Litri', 'l', '0,00') + dec('Prezzo €/L', 'p', '0,000') + dec('Importo €', 'eur', '0,00') + '<div data-info style="margin:-2px 0 8px;color:#8fc3e6;font-size:12px">' + (this._tank(car) ? 'Serbatoio ' + this._tank(car) + ' L' : '') + '</div>' +
        '<label class="chk"><input type="checkbox" name="full" checked> Pieno (serve per il consumo medio)</label>' + '<div data-g="lvl" style="display:none">' + '<label class="chk"><input type="checkbox" name="lvon"> Imposta livello del serbatoio (se non pieno)</label>' + sel('Livello serbatoio riferito a', 'lvw', ['dopo', 'prima']) + '<label class="f"><span>Livello <b data-lvinfo style="color:#34d399;font-size:14px"></b></span><input name="lvr" type="range" min="0" max="100" step="1" value="90" style="width:100%;box-sizing:border-box;margin:6px 0"></label></div>' + inp('Note', 'note', 'Facoltative');
      else if (f.type === 'maint') h = sel('Tipo', 'kind', KINDS.maint) + '<div data-g="tyre" style="display:' + (KINDS.maint[0] === 'Gomme' ? '' : 'none') + '">' + sel('Gomme montate', 'tyre', ['', 'Invernali', 'Estive', '4 Stagioni']) + '<label class="chk"><input type="checkbox" name="swap"> Invertito gomme</label></div>' + '<div data-g="brake" style="display:none">' + '<div class="sec">Lato montaggio</div><input type="hidden" name="bpos" value=""><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px">' + [['Anteriori', 'Anteriori', 1, 0], ['Posteriori', 'Posteriori', 0, 1], ['Tutte', 'Tutte', 1, 1]].map(b => '<button type="button" data-a="bpos" data-v="' + b[0] + '" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 4px;border-radius:12px;border:1.5px solid rgba(143,195,230,.25);background:rgba(255,255,255,.04);color:#fff;font-size:11px;font-weight:600;line-height:1.2;text-align:center"><span style="font-size:13px;font-weight:800;color:#fb923c">' + b[1] + '</span><div style="position:relative;width:96px;height:46px"><img src="' + CARIMG + '" style="width:100%;height:100%;object-fit:contain">' + [[75, b[2]], [22, b[3]]].map(w => w[1] ? ['10', '90'].map(y => '<span style="position:absolute;left:' + w[0] + '%;top:' + y + '%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#fb923c;box-shadow:0 0 0 3px rgba(251,146,60,.4)"></span>').join('') : '').join('') + '</div><div style="display:flex;justify-content:space-between;width:96px;font-size:8px;font-weight:700;color:#8fc3e6"><span>DIETRO</span><span>DAVANTI</span></div></button>').join('') + '</div></div>' + '<div data-g="altro" style="display:none">' + inp('Nome intervento', 'cname', 'Es. Cambio tergicristalli') + '</div>' + '<div data-g="parts" style="display:' + (KINDS.maint[0] === 'Tagliando' ? '' : 'none') + '"><div class="sec">Cosa è stato cambiato</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 10px">' + PARTS.map((p, i) => '<label class="chk"><input type="checkbox" name="pt' + i + '"> ' + p + '</label>').join('') + '</div></div>' + dt('Data', 'date', today) + dec('Km', 'km', '', kmv) + dec('Importo €', 'eur', '0,00') +
        dec('Prossimo tra (km)', 'nkm', 'Es. 15000') + dec('Prossimo tra (mesi)', 'nmesi', 'Es. 12') + inp('Note', 'note', 'Facoltative');
      else if (f.type === 'due') h = sel('Tipo', 'kind', KINDS.due) + dt('Scade il', 'date', '') + dec('Ripeti ogni (mesi, facoltativo)', 'rep', 'Es. 24') + dec('Importo €', 'eur', '0,00') + inp('Note', 'note', 'Facoltative');
      else if (f.type === 'exp') h = sel('Tipo', 'kind', KINDS.exp) + dt('Data', 'date', today) + dec('Importo €', 'eur', '0,00') + dec('Km (facoltativo)', 'km', '', '') + inp('Note', 'note', 'Facoltative');
      const ttl = f.edit ? 'Modifica · ' + TYPES[f.type].n + ' · ' + esc(car) : f.type === 'addcar' ? 'Nuova auto' : (f.type === 'km' ? 'Aggiorna km' : TYPES[f.type].n) + ' · ' + esc(car);
      return '<div class="fsplit"><div class="fl">' + h + '</div><div class="fr"><div class="sec">' + ttl + '</div>' + (f.err ? '<div class="err">' + esc(f.err) + '</div>' : '') +
        '<div class="btns fbtns"><button class="btn" data-a="close">Annulla</button><button class="btn main" data-a="save">Salva</button></div></div></div>';
    }
    _row(x, st) {
      const T = TYPES[x.t];
      let title = '', sub = '', right = '';
      if (x.t === 'fuel') {
        const p = x.l && x.eur ? x.eur / x.l : null;
        title = fEur(x.eur) + ' · ' + fN(x.l, 2) + ' L';
        sub = fDate(x.date) + ' · ' + fN(x.km) + ' km' + (p ? ' · ' + fN(p, 3) + ' €/L' : '') + (x.full ? '' : ' · parziale');
        { const fc = st && st.fc && st.fc[x.uid]; if (fc) sub += ' · ' + fN(fc.dist) + ' km dal precedente'; if (st && st.tank && x.l) sub += ' · ' + Math.round(x.l / st.tank * 100) + '% serbatoio'; right = fc ? '<span style="color:#34d399">' + fN(fc.cons, 1) + '</span><div style="font-weight:600;color:#8fc3e6">L/100 km</div>' : ''; }
      } else if (x.t === 'maint') {
        title = (x.kind === 'Altro' && x.name ? x.name : x.kind) + (x.kind === 'Freni' && x.pos ? ' · ' + x.pos : '') + (x.note ? ' · ' + x.note : '');
        sub = fDate(x.date) + (x.km ? ' · ' + fN(x.km) + ' km' : '');
        right = (x.eur ? fEur(x.eur) : '') + (x.nkm || x.ndate ? '<div style="font-weight:600;color:#8fc3e6">prossimo ' + (x.nkm ? fN(x.nkm) + ' km' : '') + (x.nkm && x.ndate ? ' / ' : '') + (x.ndate ? fDate(x.ndate) : '') + '</div>' : '');
      } else if (x.t === 'due') {
        title = x.kind + (x.note ? ' · ' + x.note : '');
        sub = 'Scade il ' + fDate(x.date) + (x.rep ? ' · ogni ' + (x.rep % 12 === 0 ? (x.rep / 12) + (x.rep === 12 ? ' anno' : ' anni') : x.rep + ' mesi') : '');
        right = x.eur ? fEur(x.eur) : '';
      } else if (x.t === 'exp') {
        title = x.kind + (x.note ? ' · ' + x.note : '');
        sub = fDate(x.date) + (x.km ? ' · ' + fN(x.km) + ' km' : '');
        right = fEur(x.eur);
      } else {
        title = 'Km ' + fN(x.km); sub = fDate(x.date);
      }
      return '<div class="row"><div class="ico" style="--c:' + (x.t === 'due' ? (DUEC[x.kind] || '#a78bfa') : T.c) + '"><ha-icon icon="' + T.i + '"></ha-icon></div><div class="rm" data-a="edit" data-u="' + esc(x.uid) + '" style="cursor:pointer"><div class="t">' + (x.t === 'due' ? dueSpan(x.kind, title) : esc(title)) + '</div><div class="s">' + esc(sub) + '</div></div><div class="rr">' + right + '</div><button class="x" data-sw="del" data-u="' + esc(x.uid) + '" style="touch-action:none" title="Trascina a sinistra per eliminare"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button></div>';
    }
    _body(car, st) {
      const s = this._s;
      if (s.tab === 'home') {
        const al = st.alerts.filter(a => (a.days != null && a.days <= 90) || (a.kmLeft != null && a.kmLeft <= 1500)).slice(0, 5).map(a => '<div class="row" data-a="alert" data-u="' + a.uid + '" style="cursor:pointer"><div class="ico' + ((a.days != null && a.days <= 7) || (a.kmLeft != null && a.kmLeft <= 1500) ? ' blink' : '') + '" style="--c:' + (a.t === 'due' ? (DUEC[a.title] || '#a78bfa') : TYPES[a.t].c) + '"><ha-icon icon="' + TYPES[a.t].i + '"></ha-icon></div><div class="rm"><div class="t">' + (a.t === 'due' ? dueSpan(a.title, a.title) : esc(a.title)) + '</div><div class="s">' + esc(a.sub) + '</div></div><div class="rr ' + this._level(a) + '">' + esc(this._alertText(a)) + '</div></div>').join('');
        return '<div class="split"><div class="pane-l"><div class="sec">Prossime scadenze</div>' + (al || '<div class="empty">Nessuna scadenza nei prossimi 3 mesi.</div>') + '<div class="hero"><div><div class="lbl">Km attuali</div><div class="big">' + fN(st.km) + '<small> km</small></div>' + (st.kmDate ? '<div style="font-size:12px;color:#8fc3e6;margin-top:3px">Aggiornato il ' + fDate(st.kmDate) + '</div>' : '') + '</div><button class="btn sm" data-a="open" data-v="km"><ha-icon icon="mdi:counter"></ha-icon>Aggiorna</button></div>' +
          '<div class="grid2">' +
          '<div class="tile"><div class="lbl">Consumo medio</div><div class="v">' + (st.cons ? fN(st.cons, 1) + ' L/100' : '–') + '</div><div class="s">' + (st.kmL ? fN(st.kmL, 1) + ' km/L' : 'servono 2 pieni') + '</div></div>' +
          '<div class="tile"><div class="lbl">Costo medio</div><div class="v">' + (st.eurL ? fN(st.eurL, 3) + ' €/L' : '–') + '</div><div class="s">carburante</div></div>' +
          '<div class="tile"><div class="lbl">Spesa del mese</div><div class="v">' + fEur(st.month) + '</div><div class="s">tutte le voci</div></div>' +
          '<div class="tile"><div class="lbl">Spesa dell\'anno</div><div class="v">' + fEur(st.year) + '</div><div class="s">tutte le voci</div></div>' + this._fuelTiles(st) + this._extraTiles(st) + '</div>' +
          '</div><div class="pane-r"><div class="cw">' + this._chart(this._s.car) + '</div>' +
          '<div class="sec">Excel</div><button class="btn" style="width:100%" data-a="export"><ha-icon icon="mdi:microsoft-excel"></ha-icon>Esporta Excel</button>' +
          '<div class="empty" data-xl style="text-align:center;font-size:11px;margin-top:10px' + (this._s.xl && !this._s.xl.ok ? ';color:#f87171' : '') + '">' + esc(this._xlText()) + '</div></div></div>';
      }
      if (s.tab === 'stat') return '<div class="statch">' + this._chart(s.car) + '</div>' + this._statBody(st);
      const list = st.it.filter(x => x.t === s.tab);
      const add = '<button class="btn main" style="width:100%;margin-bottom:8px" data-a="open" data-v="' + s.tab + '"><ha-icon icon="mdi:plus"></ha-icon>' + TYPES[s.tab].n + '</button>';
      if (s.tab === 'due') {
        const eff = x => { let d = x.date; if (x.rep) { for (let i = 0; i < 60 && daysTo(d, st.today) < -60; i++) d = addMonths(d, x.rep); } return d; };
        const all = latest(list, x => x.kind);
        const cur = all.filter(x => daysTo(eff(x), st.today) <= 90).sort((a, b) => eff(a) < eff(b) ? 1 : -1);
        const curIds = new Set(cur.map(x => x.uid));
        const hid = all.length - cur.length;
        const rest = list.filter(x => !all.some(y => y.uid === x.uid));
        const rowDue = x => {
          const d = daysTo(eff(x), st.today), a = { days: d, kmLeft: null };
          return this._row(x).replace('<div class="rr">', '<div class="rr ' + this._level(a) + '">' + esc(this._alertText(a)) + '<div style="font-weight:600;color:#8fc3e6">').replace('</div><button class="x"', '</div></div><button class="x"');
        };
        return add + '<div class="sec">Attuali</div>' + (cur.map(rowDue).join('') || '<div class="empty">Nessuna scadenza nei prossimi 3 mesi.</div>') + (hid > 0 ? '<div class="empty" style="font-size:12px">' + hid + ' scadenze oltre 3 mesi nascoste</div>' : '') + (rest.length ? '<div class="sec">Storico</div>' + rest.map(x => this._row(x)).join('') : '');
      }
      if (s.tab === 'maint') return add + this._maintBody(list, st);
      { const fb = (v, t) => '<button class="chip" style="font-size:11px;padding:4px 9px;' + ((this._s.fmode || 'month') === v ? 'background:#fb923c;color:#1b1206' : '') + '" data-a="fmode" data-v="' + v + '">' + t + '</button>';
        let cm = '', out = '<div style="display:flex;gap:6px;margin-bottom:8px">' + fb('month', 'Mensile') + fb('year', 'Annuale') + '</div>'; const grp = {}; list.forEach(x => { const k = (this._s.fmode === 'year' ? x.date.slice(0, 4) : x.date.slice(0, 7)); (grp[k] = grp[k] || []).push(x); });
        list.forEach(x => { const k = (this._s.fmode === 'year' ? x.date.slice(0, 4) : x.date.slice(0, 7)); if (k !== cm) { cm = k; const g = grp[k], eu = g.reduce((a, y) => a + (y.eur || 0), 0), li = g.reduce((a, y) => a + (y.l || 0), 0); const mc = this._s.fmode === 'year' ? '#fb923c' : (MC[+x.date.slice(5, 7)] || '#fb923c'); const nm = this._s.fmode === 'year' ? x.date.slice(0, 4) : parseYmd(x.date).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }); out += '<div style="display:flex;align-items:center;gap:8px;margin:14px 0 4px;padding:6px 10px;border-radius:10px;background:linear-gradient(90deg,' + mc + '47,' + mc + '0a);border-left:4px solid ' + mc + '"><b style="text-transform:capitalize;color:' + mc + ';font-size:14px">' + nm + '</b><span style="margin-left:auto;color:#8fc3e6;font-size:12px;font-weight:600">' + g.length + ' voci' + (li ? ' · ' + fN(li, 1) + ' L' : '') + (eu ? ' · ' + fEur(eu) : '') + '</span></div>'; } out += this._row(x, st); });
        return add + (out || '<div class="empty">Ancora nessuna voce.</div>'); }
    }

    _render() {
      if (!this._c) return;
      const s = this._s, h = this._hass;
      let inner = '';
      if (!h) inner = '<div class="msg">Caricamento…</div>';
      else if (!h.states[this._c.calendar]) {
        inner = '<div class="msg"><b>Manca il calendario dell\'auto.</b><br>In Home Assistant vai su Impostazioni › Dispositivi e servizi › Aggiungi integrazione › <b>Calendario locale</b> e chiamalo <b>Auto</b> (diventa <b>' + esc(this._c.calendar) + '</b>). Poi ricarica la pagina.</div><div style="height:8px"></div><button class="btn main" style="width:100%" data-a="setup">Apri integrazioni</button>';
      } else if (s.err) inner = '<div class="msg">' + esc(s.err) + '</div>';
      else if (!s.ready) inner = '<div class="msg">Caricamento…</div>';
      else {
        const cars = this._cars();
        if (s.car && !cars.includes(s.car) && !(s.form && s.form.type === 'addcar')) s.car = cars[0] || null;
        if (!s.car && cars.length) s.car = cars[0];
        if (s.form && s.form.type === 'addcar') inner = this._formHtml(s.car || '', null);
        else if (!cars.length) inner = '<div class="msg">Nessuna auto registrata. Aggiungi la prima per iniziare.</div><div style="height:8px"></div><button class="btn main" style="width:100%" data-a="open" data-v="addcar"><ha-icon icon="mdi:car-plus"></ha-icon>Aggiungi auto</button>';
        else {
          const st = this._stats(s.car);
          inner = '<div class="chips">' + '' + (s.form ? '' : '<button class="chip addcar" data-a="open" data-v="addcar">+ Auto</button>') + (s.form ? '' : '<button class="chip addtop" data-a="addpop">+ Aggiungi</button>') + (s.form ? '' : '<button class="chip tcambm" data-a="swcar" title="Cambia auto"><ha-icon icon="mdi:swap-horizontal" style="--mdc-icon-size:16px;vertical-align:-3px"></ha-icon> Cambia Auto</button>') + '</div>';
          if (s.form) inner += this._formHtml(s.car, st);
          else { const tb = t => { const tc = { home: '#2dd4bf', fuel: '#fb923c', maint: '#facc15', due: '#f87171', exp: '#a78bfa', stat: '#38bdf8' }[t[0]]; return '<button class="tab' + (s.tab === t[0] ? ' on' : '') + '" style="' + (s.tab === t[0] ? 'background:' + tc + ';border-color:' + tc + ';color:#0b1b2b' : 'border-color:' + tc + ';color:' + tc) + '" data-a="tab" data-v="' + t[0] + '">' + t[1] + '</button>'; }; inner += '<div class="tabs">' + TABS.slice(0, 3).map(tb).join('') + '<div class="tspace"></div>' + TABS.slice(3).map(tb).join('') + '<button class="tab tcamb" data-a="swcar" title="Cambia auto"><ha-icon icon="mdi:swap-horizontal" style="--mdc-icon-size:16px;vertical-align:-3px"></ha-icon> Cambia Auto</button></div>' + this._body(s.car, st); }
        }
      }
      const _sc = (this._r.querySelector('.w') || { scrollTop: 0 }).scrollTop;
      const th = this._th(); const thc = (th.mode === 'light' ? 'light ' : '') + (th.bg ? 'custom' : ''); const ths = th.bg ? '--iac-bg:' + th.bg + ';--iac-fg:' + this._fg(th.bg) + ';' : '';
      this._r.innerHTML = '<style>' + CSS + '</style><ha-card class="' + thc + '" style="' + ths + '"><div class="w"><div class="head"><div class="title"><span class="gtitle"><ha-icon icon="mdi:car" style="--mdc-icon-size:28px;color:#fb923c;vertical-align:-4px;margin-right:6px"></ha-icon>Garage Auto</span>' + '<div style="font-size:10px;letter-spacing:.06em;text-transform:none;color:#8fc3e6;font-weight:600;margin-top:2px">v' + VERSIONE + ' <button class="gear" data-a="tpanel" title="Aspetto"><ha-icon icon="mdi:cog"></ha-icon></button></div></div>' + '<div class="side">' + (this._img(s.car) ? '<img class="carimg" src="' + this._img(s.car) + '">' : '') + '<button class="swbtn2" data-a="swcar" title="Cambia auto"><ha-icon icon="mdi:swap-horizontal"></ha-icon><span>Cambia Auto</span></button></div></div>' + (s.tpanel ? this._tpanel() : '') + inner + (s.addPop ? '<div class="apop"><div class="apt">Aggiungi<button class="apx" data-a="addpop">×</button></div><div class="apg">' + ['fuel','maint','due','exp'].map(k => '<button class="btn' + (k === 'fuel' ? ' main' : '') + '" data-a="open" data-v="' + k + '"><ha-icon icon="' + TYPES[k].i + '"></ha-icon>' + TYPES[k].n + '</button>').join('') + '</div><button class="btn" data-a="open" data-v="addcar" style="width:100%;margin-top:8px"><ha-icon icon="mdi:car-plus"></ha-icon>Nuova auto</button></div>' : '') + (s.alertUid ? '<div class="apop"><div class="apt">Già fatta?</div><div class="apgs"><button class="btn main" data-a="alertdone" data-u="' + s.alertUid + '">Sì, già fatta</button><button class="btn" data-a="alertclose">Non ancora</button></div></div>' : '') + '</div></ha-card>';
      if (this._r.querySelector('.w')) this._r.querySelector('.w').scrollTop = _sc;
      if (this._s.form && this._s.form.type === 'km') { const ki = this._r.querySelector('input[name="km"]'); if (ki) { ki.focus(); ki.select(); } }
    }
  }

  if (!customElements.get('igor-auto-card')) customElements.define('igor-auto-card', IgorAutoCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'igor-auto-card', name: 'Auto', description: 'Registro auto: rifornimenti, manutenzione, scadenze, km e spese (v' + VERSIONE + ')' });
  console.info('%c IGOR-AUTO-CARD %c v' + VERSIONE, 'background:#fb923c;color:#1b1206;font-weight:700;border-radius:3px 0 0 3px', 'background:#12304d;color:#fff;border-radius:0 3px 3px 0');
})();
