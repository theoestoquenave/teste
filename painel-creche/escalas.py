"""Quem cobre a noite do hotel em cada dia, a partir da planilha "Escalas hotel" do Drive.

Uso: python3 -I escalas.py escalas.xlsx saida.json [AAAA-MM-DD]

- Lê só as abas com mês e ano no nome ("Dezembro 26", "Janeiro 27").
- Cada aba é um calendário: uma linha com os dias, seguida das linhas de turnos.
- Turno da noite: horário que começa às 16h ou depois e termina até as 9h ("Ana (20 as 8h)").
  A noite do dia D é a que começa na tarde/noite de D, a mesma da "noite de hotel" do painel.
- "ok" na célula = confirmado na planilha.
- Um dia que aparece em duas abas (ex.: 01/01 nas abas de dezembro e janeiro) vale pela aba do próprio mês.
- Sai só o primeiro nome escrito na planilha e o horário: nada de telefone ou valores.
"""
import json, re, sys, datetime as dt
import openpyxl

ENT, OUT = sys.argv[1], sys.argv[2]
HOJE = dt.date.fromisoformat(sys.argv[3]) if len(sys.argv) > 3 else dt.date.today()
MESES = {"jan": 1, "fev": 2, "mar": 3, "abr": 4, "mai": 5, "jun": 6, "jul": 7, "ago": 8, "set": 9, "out": 10, "nov": 11, "dez": 12}
HORA = re.compile(r"\((\d{1,2})(?:[:h]\d{0,2})?\s*h?\s*(?:as|às|a|-)\s*(\d{1,2})(?:[:h]\d{0,2})?\s*h?\s*\)", re.I)


def dia(v):
    if isinstance(v, bool):
        return None
    if isinstance(v, (int, float)) and float(v).is_integer() and 1 <= v <= 31:
        return int(v)
    if isinstance(v, str):
        m = re.match(r"^\s*(\d{1,2})(\s|$)", v)
        if m and 1 <= int(m.group(1)) <= 31 and not re.search(r"[a-zA-Z]{3}", v.split("R$")[0]):
            return int(m.group(1))
    return None


def linha_de_dias(r):
    cel = [c for c in r if c is not None and str(c).strip() != ""]
    return bool(cel) and all(dia(c) is not None for c in cel)


achados = {}  # data -> (do_proprio_mes, [turnos])
wb = openpyxl.load_workbook(ENT, data_only=True, read_only=True)
for ws in wb.worksheets:
    m = re.match(r"^\s*([A-Za-zçÇ]+)\s+(\d{2}|\d{4})\s*$", ws.title)
    if not m or m.group(1)[:3].lower() not in MESES:
        continue
    mes, ano = MESES[m.group(1)[:3].lower()], int(m.group(2)) % 100 + 2000
    rows = [list(r) for r in ws.iter_rows(values_only=True)]
    cols, desloc, ultimo = {}, None, None
    for r in rows:
        if linha_de_dias(r):
            cols = {}
            for i, c in enumerate(r):
                d = dia(c)
                if d is None:
                    continue
                if desloc is None:
                    desloc = -1 if d > 20 else 0
                elif ultimo is not None and d < ultimo:
                    desloc += 1
                ultimo = d
                mm, aa = mes + desloc, ano
                if mm < 1: mm, aa = 12, ano - 1
                if mm > 12: mm, aa = 1, ano + 1
                try:
                    cols[i] = (dt.date(aa, mm, d), desloc == 0)
                except ValueError:
                    pass
            continue
        for i, c in enumerate(r):
            if i not in cols or not isinstance(c, str):
                continue
            t = re.sub(r"\s+", " ", c).strip()
            h = HORA.search(t)
            if not h:
                continue
            ini, fim = int(h.group(1)), int(h.group(2))
            if not (ini >= 16 and fim <= 9):
                continue
            nome = t[:h.start()].strip(" -:") or "(sem nome)"
            data, proprio = cols[i]
            ant = achados.get(data)
            turno = {"nome": nome, "horario": f"{ini}h às {fim}h", "confirmado": bool(re.search(r"\bok\b", t[h.end():], re.I))}
            if ant is None or (proprio and not ant[0]):
                achados[data] = (proprio, [turno])
            elif ant[0] == proprio:
                ant[1].append(turno)

linhas = []
for data in sorted(achados):
    if data < HOJE - dt.timedelta(days=7):
        continue
    ts = achados[data][1]
    linhas.append({"data": data.isoformat(), "nome": " e ".join(t["nome"] for t in ts),
                   "horario": " / ".join(t["horario"] for t in ts), "confirmado": all(t["confirmado"] for t in ts)})
meta = [
    {"label": "Origem", "value": "Google Drive: 'Escalas hotel.xlsx' (turnos da noite)"},
    {"label": "Gerado em", "value": dt.datetime.now(dt.timezone.utc).isoformat()},
]
json.dump({"rows": linhas, "meta": meta}, open(OUT, "w"), ensure_ascii=False)
print("noites com escala:", len(linhas), "de", linhas[0]["data"] if linhas else "-", "a", linhas[-1]["data"] if linhas else "-", file=sys.stderr)
