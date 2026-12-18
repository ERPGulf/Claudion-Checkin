# AI assistant: what the screens need from the server

The screens run on sample data (`v2/modules/assistant/data.js`). That file is the only place to change when a real source exists. Everything below comes from reading the sibling ChangAI app's server code and its web front end; nothing was called. How ChangAI signs people in from the phone is open question 1 in `API_REQUESTS.md`.

## Methods that already exist (Frappe app `changai`, `changai.changai.api.v2`)

| Method | In | Out | Screens |
| --- | --- | --- | --- |
| `text2sql_pipeline_v2.run_text2sql_pipeline` | `user_question`, `chat_id` | `{ Question, SQL, Tables, Fields, Error, result, Bot, ... }`. `Bot` is the formatted answer text; `result` holds the rows; on trouble `Bot` is a sentence and `Error` is set | G1 to G5: send a question, show `Bot`, build the number or table card from `result` |
| `text2sql_pipeline_v2.support_bot` | `message` | `{ ... }` for help questions | not needed |
| `store_chats.get_chat_history` | `session_id` | last 5 turns as `[{ human }, { ai }]` | G7 only in part: the last 5 turns of one conversation, not a list of conversations |
| `store_chats.save_turn_2` | `session_id`, `user_text`, `bot_text` | document name | stores one turn; `session_id` is the conversation |
| `text2sql_pipeline_v2.whoami` | none | the signed-in user | not needed |

`chat_id` / `session_id` is a text the caller invents, so one value per conversation works as the conversation id on the phone.

## What the screens still need

1. **A typed answer.** `run_text2sql_pipeline` returns free text in `Bot` plus raw `result` rows. The number card (G3) and table card (G4) need a stable shape. Suggested: add `answer: { kind: "number" | "table" | "text", label, value, unit, columns: [{ key, label, align }], rows, answered_at }` next to `Bot`, and `status: "ok" | "no_answer" | "error"` so G5 does not depend on matching sentences.
2. **"Could not answer" as a status** (G5), plus `suggestions: [{ icon?, text }]` for follow-up questions. The sample uses fixed texts.
3. **List of conversations** (G7). Suggested `list_conversations(search?, start?, page_length?)` returning `[{ id, title, question_count, last_at }]`, and `get_conversation(id)` returning the messages in the shapes of `data.js` (user text, answers with `answer`). `get_chat_history` keeps only 5 turns and has no titles.
4. **Feedback on an answer** (G8). Suggested `send_feedback(chat_id, message_id, rating: "up" | "down", reasons: [..], note)`. Reasons in the design: wrong number, wrong dates, did not understand me, too long. The admin sees the note with the question.
5. **A message id** for each answer so feedback can point at it.
6. **Time limit.** G2 says an answer can take up to a minute: the pipeline runs inside the request, so the app needs a long timeout, or a job id to poll.
7. **Language.** Questions come in English or Arabic; answers should come back in the question's language. Server text is shown as it is.
8. **Voice** (G6). No server method is needed if the phone turns speech into text; it needs a native speech package and a new store build.
9. **Which modules a person has**: `employee_app.modules.get_my_modules`, see `API_REQUESTS.md`.
