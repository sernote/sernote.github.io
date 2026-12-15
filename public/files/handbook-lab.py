"""Опыты из хэндбука AI Platform. Python 3.9+, стандартная библиотека.

python3 handbook-lab.py             # все восемь опытов
python3 handbook-lab.py kv          # один опыт
python3 handbook-lab.py kv --config config.json
python3 handbook-lab.py kv --shared 0

Параметры моделей взяты из открытых конфигураций. Остальные данные вымышлены. Сетевых вызовов
нет. В примере с повторной записью таблица SQLite существует только в памяти.
"""

import argparse
import json
import sqlite3
from contextlib import closing
from math import ceil
from pathlib import Path


def meeting():
    # Одна строка на встречу, в том числе если у неё нет поручений.
    on_time = set(range(1, 96))
    correct = set(range(1, 88)) | set(range(96, 99))
    assert len(on_time) == 95 and len(correct) == 90
    both = len(on_time & correct)
    assert both == 87
    print(f"meeting   вовремя и верно: {both}/100, диапазон до сверки по встречам: 85…90")


def stream_state(events):
    """Функция принимает уже разобранные события SSE одного ответа."""
    for event in events:
        kind = event["type"]
        if kind == "response.completed":
            return "complete" if event["response"]["status"] == "completed" else "invalid"
        if kind in ("response.incomplete", "response.failed", "error"):
            return kind
    return "interrupted"


def stream():
    # Статус HTTP 200 у всех ответов. Оставлены только нужные для опыта поля.
    text = [{"type": "response.output_text.delta", "delta": "Готово"},
            {"type": "response.output_text.done", "text": "Готово"}]
    end = {"type": "response.completed", "response": {"status": "completed"}}
    assert stream_state(text) == "interrupted"
    assert stream_state(text + [end]) == "complete"
    for kind in ("response.incomplete", "response.failed", "error"):
        assert stream_state(text + [{"type": kind}]) == kind
    print("stream    HTTP 200, один текст, два исхода: interrupted / complete")


def admission():
    # FIFO. Четыре места свободны в момент t=0. Все задания идут по 1 с.
    ahead, workers, run_ms = 24, 4, 1000
    finish_ms = (ahead // workers + 1) * run_ms
    assert finish_ms == 7000 and finish_ms > 4000
    # Отдельный ответ 429 с Retry-After: 1. Секунды переведены в миллисекунды.
    remaining_ms, retry_after_s = 700, 1
    assert retry_after_s * 1000 > remaining_ms
    print(f"admission ответ через {finish_ms} мс при лимите 4000 мс. Повтор через 1 с опоздает")


# Числа из config.json. Только обычное полное внимание, одинаковые слои и
# ключ и значение по 2 байта на элемент. В расчёт не входят веса и буферы.
MODELS = {
    # mistralai/Mistral-7B-v0.3 @ caa1feb0e54d415e2df31207e5f4e273e33509b1
    "Mistral-7B-v0.3": dict(num_hidden_layers=32, num_attention_heads=32,
                            num_key_value_heads=8, hidden_size=4096),
    # Qwen/Qwen2.5-7B-Instruct @ a09a35458c702b33eeacc393d103063234e8bc28
    "Qwen2.5-7B-Instruct": dict(num_hidden_layers=28, num_attention_heads=28,
                                num_key_value_heads=4, hidden_size=3584),
}


def bytes_per_token(config):
    head = config.get("head_dim")
    if head is None:
        head, remainder = divmod(config["hidden_size"], config["num_attention_heads"])
        if remainder:
            raise ValueError("Уточните head_dim в описании архитектуры")
    return 2 * config["num_hidden_layers"] * config["num_key_value_heads"] * head * 2


def footprint(config, count=20, prompt=8192, shared=4096, extra=0):
    # Общие блоки одного полного префикса уже есть. Все границы кратны блоку.
    slots = shared + count * (prompt - shared + extra)
    return slots * bytes_per_token(config) / 2**30


def kv(config_path=None, shared=4096):
    # Сколько полных диалогов поместится в 12 ГиБ при ответе в 1024 токена.
    # Сначала вычитаем общий префикс один раз, затем делим на частные позиции.
    for name, config in MODELS.items():
        start = footprint(config, shared=shared)
        end = footprint(config, shared=shared, extra=1024)
        positions = 12 * 2**30 // bytes_per_token(config)
        limit = (positions - shared) // (8192 - shared + 1024)
        assert footprint(config, limit, shared=shared, extra=1024) <= 12
        assert footprint(config, limit + 1, shared=shared, extra=1024) > 12
        if shared == 4096:
            assert (start, end) == ((10.5, 13) if name.startswith("Mistral") else (4.59375, 5.6875))
        print(f"kv        {name}: {bytes_per_token(config) // 1024} КиБ/токен, {start:g} → {end:g} ГиБ. "
              f"Лимит диалогов при 12 ГиБ: {limit}")
    if config_path:
        config = json.loads(config_path.read_text(encoding="utf-8"))
        if (not any(all(config.get(k) == v for k, v in known.items()) for known in MODELS.values())
                or config.get("head_dim", 128) != 128 or config.get("use_sliding_window", False)):
            raise ValueError("Ожидается config.json одной из двух моделей главы 09")
        print(f"kv        локальный config.json: {bytes_per_token(config)} байт/токен")


def retrieval():
    # A и A2 — два перекрывающихся куска с одним и тем же правилом.
    rule = {"A": 1, "A2": 1, "B": 2, "C": 3}
    required = {1, 2}

    def recall(ids):
        found = {rule[item] for item in ids}
        return len(required & found) / len(required)

    candidates = ["A", "A2", "C", "B"]
    reranked = ["A", "B", "A2", "C"]
    assert recall(candidates[:3]) == 0.5 and recall(reranked[:3]) == 1
    assert recall(reranked[:1]) == 0.5
    print("retrieval Recall@3: 1/2 → 2/2; после обрезки до первого отрывка снова 1/2")


def write():
    # Учебный получатель. Проверку прав, подтверждение и срок хранения
    # ключа делает вызывающая сторона. Весь эффект — одна строка SQLite.
    with closing(sqlite3.connect(":memory:")) as db:
        db.execute("""CREATE TABLE task (
            id INTEGER PRIMARY KEY, workspace TEXT NOT NULL,
            op_key TEXT NOT NULL, payload TEXT NOT NULL,
            UNIQUE(workspace, op_key))""")

        def create(key, version):
            with db:
                db.execute("""INSERT INTO task(workspace, op_key, payload)
                              VALUES ('demo', ?, ?)
                              ON CONFLICT(workspace, op_key) DO NOTHING""", (key, version))
                row_id, stored = db.execute("""SELECT id, payload FROM task
                    WHERE workspace='demo' AND op_key=?""", (key,)).fetchone()
                if stored != version:
                    raise ValueError("conflict")
                return f"T{row_id}"

        # Версия черновика неизменна. Ответ первой записи не используем.
        create("check-1", "check-v2")
        replay = create("check-1", "check-v2")
        assert replay == "T1" and db.execute("SELECT count(*) FROM task").fetchone()[0] == 1
        try:
            create("check-1", "check-v3")
        except ValueError as exc:
            assert str(exc) == "conflict"
        else:
            raise AssertionError("Пропустили подмену параметров")
        duplicate = create("check-2", "check-v2")
        assert duplicate == "T2"
        print(f"write     прежний ключ: {replay}, изменённый черновик: conflict, новый ключ: {duplicate}")


def cost():
    # Копейки. Включаем все попытки, в том числе вызовы без результата.
    before = 1200 * 400 / 960
    after = 2040 * 250 / 850
    assert (before, after) == (500, 600)
    max_kopecks = (850 * int(before)) // 2040
    assert max_kopecks == 208 and 2040 * 209 > 850 * before
    # Тариф за 1000 обычных входных токенов 200 коп., за чтение 50 коп.
    total = ((10000 - 7000) * 200 + 7000 * 50) / 1000
    assert total == 950
    print(f"cost      задача: {before:g} → {after:g} коп., предел за вызов: {max_kopecks} коп., вход: {total:g} коп.")


def incident():
    # Точные наблюдения, метод ближайшего ранга. Без интерполяции Prometheus.
    def p95(times):
        return sorted(times)[ceil(len(times) * 0.95) - 1]

    a, b = [100] * 95, [3000] * 5
    assert (p95(a) + p95(b)) / 2 == 1550
    assert p95(a + b) == 100
    accepted = set(range(600))
    done = set(range(430))
    failed = set(range(430, 510))
    cancelled = set(range(510, 540))
    running = set(range(540, 580))
    unknown = accepted - done - failed - cancelled - running
    assert len(unknown) == 20
    print(f"incident  среднее двух p95: 1550 мс, общий p95: 100 мс; без исхода: {len(unknown)}/600")


EXAMPLES = {fn.__name__: fn for fn in (meeting, stream, admission, kv, retrieval, write, cost, incident)}

if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Запустите Python без -O, чтобы работали проверки")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("example", choices=["all", *EXAMPLES], default="all", nargs="?")
    parser.add_argument("--config", type=Path, help="config.json для сверки в опыте kv")
    parser.add_argument("--shared", type=int, default=4096, help="общие позиции KV (0…8192)")
    args = parser.parse_args()
    if (args.config or args.shared != 4096) and args.example not in ("all", "kv"):
        parser.error("--config и --shared применяются только к kv")
    if not 0 <= args.shared <= 8192:
        parser.error("длина префикса должна быть от 0 до 8192")
    for name, example in EXAMPLES.items():
        if args.example in (name, "all"):
            if name == "kv":
                kv(args.config, args.shared)
            else:
                example()
