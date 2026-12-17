# RAG: поиск рецептов и генерация ответов

Пакет `rag` отвечает за поиск рецептов по вопросу пользователя и формирование ответа. Поиск выполняется собственной реализацией BM25, ответ составляет языковая модель строго по найденным рецептам. Backend вызывает функции из `pipeline.py`: `suggest_recipes` и `answer_with_recipe` для подбора рецептов, `compose_question` для уточнений из истории чата и `generate_chat_title` для названия чата. Ответ одним сообщением `answer_question` используется бенчмарком и старым API.

Устройство поиска и обоснование выбранной предобработки описаны в [docs/rag/rag.md](../../docs/rag/rag.md), тестовый набор и метрики — в [docs/rag/benchmark.md](../../docs/rag/benchmark.md).

## 1. Структура

```text
rag/
├── pipeline.py
├── bm25.py
├── text.py
├── stemmer.py
├── dialog.py
├── corpus.py
├── generation.py
├── llm.py
├── config.py
├── metrics.py
├── benchmark.py
├── data/
│   ├── corpus.json
│   ├── benchmark_corpus.json
│   └── benchmark_questions.json
├── results/
├── tests/
├── .env.example
└── requirements-rag.txt
```

- **`pipeline.py`** — выбор рецепта из списка: `suggest_recipes(question)`, `answer_with_recipe(question, recipe_id)` и `compose_question(question, history)` для уточнений из истории чата; название чата: `generate_chat_title(question)`; ответ одним сообщением `answer_question(question)` и поиск `retrieve(question, k)` для бенчмарка.
- **`bm25.py`** — индекс и ранжирование BM25.
- **`text.py`**, **`stemmer.py`** — токенизация, стоп-слова, лемматизация через pymorphy3 и запасной стеммер Snowball, синонимы, родовые слова и исключения ингредиентов.
- **`dialog.py`** — сборка запроса из истории чата: добавленные и исключённые продукты.
- **`corpus.py`** — загрузка и проверка корпуса и тестового набора.
- **`generation.py`** — промпт, контекст для модели и разбор её ответа.
- **`llm.py`** — HTTP-клиент для GigaChat API, Ollama и OpenAI-совместимых API. Для GigaChat сам получает токен доступа по ключу авторизации и обновляет его, когда срок действия подходит к концу.
- **`config.py`** — параметры и переменные окружения.
- **`metrics.py`** — Recall@k и MRR.
- **`benchmark.py`** — бенчмарк, запускается командой `python -m rag.benchmark`.
- **`data/`** — корпус приложения из 200 рецептов (`corpus.json`), корпус бенчмарка из 30 рецептов (`benchmark_corpus.json`) и тестовый набор из 15 вопросов.
- **`results/`** — результаты прогонов бенчмарка в JSON: `benchmark_results.json` — последний прогон (GigaChat), `benchmark_results_qwen.json` — прогон на локальной модели `qwen2.5:7b`.

## 2. Установка

Команды выполняются в PowerShell из папки `backend/` после установки зависимостей backend (см. [backend/README.md](../README.md)):

```powershell
.\.venv\Scripts\python.exe -m pip install -r rag\requirements-rag.txt
```

Файл ставит pymorphy3 для лемматизации. Если библиотека не установлена, используется встроенный стеммер; какой вариант сработал, видно в первых строках вывода бенчмарка.

## 3. Языковая модель

Основной вариант — облачная модель GigaChat через API. Можно подключить и локальную модель через Ollama или другой OpenAI-совместимый API. Настройки задаются в файле `rag\.env`, который не попадает в Git. Шаблон лежит в `rag\.env.example`.

### GigaChat API

1. Зарегистрироваться в [личном кабинете GigaChat API](https://developers.sber.ru/studio), создать проект GigaChat API и на странице проекта получить **ключ авторизации** (Authorization Key). Для физических лиц доступен бесплатный пакет токенов.
2. Создать файл настроек:

```powershell
copy rag\.env.example rag\.env
```

3. Открыть `rag\.env` и вставить ключ после `RAG_LLM_API_KEY=`. Ключ вставляется целиком, без слова `Basic` и без кавычек.
4. Скачать корневой сертификат Минцифры. Без него сервер авторизации GigaChat не пройдёт проверку SSL:

```powershell
Invoke-WebRequest "https://gu-st.ru/content/lending/russian_trusted_root_ca_pem.crt" -OutFile rag\russian_trusted_root_ca_pem.crt
```

Путь к сертификату уже указан в шаблоне: `RAG_LLM_CA_BUNDLE=rag/russian_trusted_root_ca_pem.crt`. Если сертификат установлен в систему (например, через Госуслуги), строку можно удалить.

5. Проверить подключение:

```powershell
.\.venv\Scripts\python.exe -c "from rag.llm import chat; print(chat([{'role': 'user', 'content': 'Привет'}]))"
```

В шаблоне указана модель `GigaChat-2` — это GigaChat 2 Lite: самая быстрая и дешёвая в линейке. Если ответы окажутся слабыми, можно указать `GigaChat-2-Pro` или `GigaChat-2-Max`. Токен доступа живёт 30 минут, программа запрашивает новый сама. `RAG_GIGACHAT_SCOPE` для физических лиц — `GIGACHAT_API_PERS`, для компаний — `GIGACHAT_API_B2B` или `GIGACHAT_API_CORP`.

### Локальная модель через Ollama

1. Установить [Ollama](https://ollama.com) и запустить приложение.
2. Скачать модель:

```powershell
ollama pull qwen2.5:7b
```

3. В `rag\.env` заменить строки GigaChat на закомментированный блок Ollama из шаблона.

Модели нужно около 8 ГБ оперативной памяти. Ответ на один вопрос на процессоре занимает от 1 до 3 минут.

### OpenAI-совместимый API

В `rag\.env` указать:

```text
RAG_LLM_PROVIDER=openai
RAG_LLM_BASE_URL=<адрес API провайдера>
RAG_LLM_MODEL=<название модели>
RAG_LLM_API_KEY=<ключ>
```

### Переменные окружения

| Переменная | По умолчанию | Назначение |
| --- | --- | --- |
| `RAG_LLM_PROVIDER` | — | `gigachat`, `ollama` или `openai` |
| `RAG_LLM_MODEL` | — | название модели |
| `RAG_LLM_BASE_URL` | `https://api.giga.chat/v1` для GigaChat, `http://localhost:11434` для Ollama | адрес сервера модели |
| `RAG_LLM_API_KEY` | — | для GigaChat — ключ авторизации, для OpenAI-совместимого API — ключ API, для Ollama не нужен |
| `RAG_GIGACHAT_SCOPE` | `GIGACHAT_API_PERS` | версия API GigaChat: `GIGACHAT_API_PERS`, `GIGACHAT_API_B2B` или `GIGACHAT_API_CORP` |
| `RAG_GIGACHAT_AUTH_URL` | `https://ngw.devices.sberbank.ru:9443/api/v2/oauth` | адрес получения токена GigaChat |
| `RAG_LLM_CA_BUNDLE` | — | путь к дополнительному корневому сертификату в формате PEM |
| `RAG_LLM_VERIFY_SSL` | `true` | `false` отключает проверку SSL; только для временной проверки, не для работы |
| `RAG_LLM_TEMPERATURE` | `0` | температура генерации; GigaChat не принимает 0, поэтому ему передаётся 0.01 |
| `RAG_LLM_SEED` | `42` для Ollama | зерно генерации |
| `RAG_LLM_NUM_CTX` | `8192` | размер контекста Ollama |
| `RAG_LLM_MAX_TOKENS` | `800` | максимальная длина ответа |
| `RAG_LLM_TIMEOUT` | `600` | время ожидания ответа, секунды |
| `RAG_CONTEXT_TOP_K` | `3` | сколько найденных рецептов передаётся модели |
| `RAG_SUGGEST_TOP_K` | `4` | сколько рецептов максимум попадает в список вариантов |
| `RAG_SUGGEST_MIN_RELATIVE_SCORE` | `0.35` | минимальная оценка кандидата относительно лучшего найденного |
| `RAG_SUGGEST_MIN_COVERAGE` | `0.3` | минимальная доля термов запроса (по IDF), найденных в рецепте |
| `RAG_NORMALIZER` | `auto` | `auto`, `pymorphy3`, `stem` или `none` |

Переменные, заданные в PowerShell (`$env:RAG_LLM_MODEL="qwen2.5:7b"`), имеют приоритет над `rag\.env`.

Если модель не настроена или недоступна, `suggest_recipes`, `answer_with_recipe` и `answer_question` завершаются ошибкой, и backend возвращает код 503. `generate_chat_title` в этом случае не завершается ошибкой, см. ниже. Если BM25 не нашёл ни одного подходящего рецепта, модель не вызывается и сразу возвращается отказ.

### Выбор рецепта из списка

Сценарий в два шага:

```python
from rag.pipeline import suggest_recipes, answer_with_recipe

variants = suggest_recipes("Что приготовить из курицы и грибов?")
answer = answer_with_recipe("Что приготовить из курицы и грибов?", variants["options"][0]["id"])
```

`suggest_recipes` возвращает `{"answer": ..., "options": [{"id", "title", "description", "recipe"}]}`, вариантов от 0 до 4. Рецепты с ингредиентами, которые пользователь исключил в вопросе («без лука», «не люблю грибы»), в список не попадают; список исключений можно передать и отдельно: `suggest_recipes(question, exclude=["лук"])`. `answer_with_recipe` описывает шаги приготовления и не повторяет ингредиенты: их показывает карточка рецепта. `answer_with_recipe` возвращает `{"answer", "sources", "recipe"}` — тот же формат, что у `answer_question`. Как отбираются кандидаты, описано в [docs/rag/rag.md](../../docs/rag/rag.md#6-выбор-рецепта-из-списка). Уточнения из истории чата («добавь сыр», «убери лук») собирает `compose_question(question, history)`: результат передаётся в `suggest_recipes` как обычный вопрос, см. [docs/rag/rag.md](../../docs/rag/rag.md#уточнения-в-диалоге). `answer_question` и бенчмарк работают по-прежнему.

### Название чата

```python
from rag.pipeline import generate_chat_title

generate_chat_title("Что я могу приготовить из курицы и помидоров?")
```

Возвращает короткое название чата не длиннее 60 символов, например `Курица с помидорами`. Если модель недоступна или вернула пустой ответ, функция не завершается ошибкой, а возвращает начало сообщения, обрезанное до 60 символов. Подробнее — в [docs/rag/rag.md](../../docs/rag/rag.md#7-название-чата).

## 4. Бенчмарк

```powershell
.\.venv\Scripts\python.exe -m rag.benchmark
```

Каждый запуск заново выполняет поиск и генерацию для всех 15 вопросов, выводит найденные документы, ответы, четыре метрики и список ошибок. Подробный результат сохраняется в `rag\results\benchmark_results.json`.

| Параметр | Значение по умолчанию | Описание |
| --- | --- | --- |
| `--k` | `5` | k для Recall@k |
| `--mrr-depth` | `10` | глубина поиска первого релевантного документа для MRR |
| `--context-k` | `3` | сколько документов передаётся модели |
| `--manual` | выключен | ручная оценка каждого ответа (`y` / `n`, Enter оставляет автоматическую оценку) |
| `--no-llm` | выключен | только Recall@k и MRR, без генерации |
| `--normalizer` | `auto` | способ нормализации слов |
| `--output` | `rag\results\benchmark_results.json` | файл для результатов |

Коды завершения: `0` — прогон выполнен полностью, `1` — генерация не выполнялась или модель возвращала ошибки (Accuracy и Correct Rejection Rate не считаются), `2` — ошибка в корпусе или тестовом наборе.

Полный прогон через GigaChat занимает меньше минуты, на `qwen2.5:7b` через Ollama — около получаса. Во время работы бенчмарка не нажимайте Ctrl+C в окне терминала: это прерывает прогон.

## 5. Корпус

Корпусов два, оба в кодировке UTF-8:

- `data/corpus.json` — 200 рецептов (`D01`–`D200`), по нему ищут backend и интерфейс;
- `data/benchmark_corpus.json` — 30 рецептов (`D01`–`D30`), по нему работает бенчмарк. Тестовый набор размечен именно под эти 30 документов, поэтому при пополнении корпуса приложения метрики не меняются.

Первые 30 документов корпуса приложения совпадают с корпусом бенчмарка, кроме полей `nutrition` и `image_url`: в корпусе бенчмарка нет КБЖУ и картинок; тест `test_app_corpus_extends_benchmark_corpus` следит, чтобы они не разошлись. Каждый рецепт — отдельный документ с постоянным ID вида `D01`.

```json
{
  "id": "D01",
  "title": "Курица с шампиньонами в сливочном соусе",
  "servings": null,
  "cooking_time_minutes": 40,
  "ingredients": [{"name": "Шампиньоны", "amount": "150 г"}],
  "steps": ["Вымойте грибы и куриное филе..."],
  "nutrition": null,
  "image_url": null,
  "source": {"type": "web", "site": "food.ru", "author": "...", "url": "https://...", "license": "...", "retrieved": "2026-11-20", "verified": true}
}
```

Обязательны только `id`, `title` и хотя бы одно из полей `ingredients`, `steps` или `text`. Документ можно задать и обычным текстом:

```json
{"id": "D201", "title": "Название рецепта", "text": "Ингредиенты и шаги приготовления"}
```

В индекс попадают название, названия ингредиентов, шаги и `text`. Карточка рецепта для интерфейса строится только из документов со списком ингредиентов. Значения КБЖУ в `nutrition` указываются на 100 г, как на сайтах-источниках, и только если они есть в источнике. В `image_url` для рецептов ВкусВилла указана ссылка на фото со страницы рецепта (`og:image`); фото принадлежат ВкусВиллу.

Корпус загружается один раз при запуске backend. После изменения `corpus.json` backend нужно перезапустить: `--reload` следит только за файлами `.py`.

После изменения корпуса бенчмарка нужно проверить его и тестовый набор:

```powershell
.\.venv\Scripts\python.exe -m rag.benchmark --no-llm
```

Бенчмарк сообщит об ошибках формата и о вопросах, которые ссылаются на несуществующие документы.

## 6. Тесты

```powershell
.\.venv\Scripts\python.exe -m pytest -q rag\tests
```

Тесты проверяют нормализацию текста, синонимы и родовые слова, формулы BM25 на примере из лекции, формат ответов `answer_question`, `suggest_recipes` и `answer_with_recipe`, отбор кандидатов и исключение ингредиентов, сборку запроса из истории чата, название чата, отказы, отбрасывание несуществующих источников, HTTP-клиент модели и расчёт метрик. Вместо настоящей модели в тестах используется подставной ответ, поэтому они проходят без GigaChat, без Ollama и без сети.
