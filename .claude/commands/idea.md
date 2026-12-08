---
description: Anotar una idea o pendiente como ticket de Backlog.md sin desviar la tarea en curso
argument-hint: <la idea, en una o dos líneas>
---

Anotá esto como ticket nuevo en el backlog del repo y volvé a lo que estábamos haciendo:

$ARGUMENTS

Reglas:
- Crealo con `backlog task create` (estado To Do). Nunca edites los archivos de `backlog/` a mano.
- Título corto y concreto. En la descripción, dos o tres líneas: qué es y por qué surgió, con el contexto mínimo de lo que estábamos haciendo para que otra sesión (u otro LLM) lo entienda sin esta conversación.
- Si la idea nombra archivos, agregalos con `--ref`. Si depende de otro ticket que ya existe, usá `--dep`. Ponele una etiqueta (`-l`) si encaja en alguna que ya se use (`backlog task list --plain` para ver).
- No investigues, no planifiques ni empieces la idea. Solo anotarla.
- Respondé en una línea con el id y el título del ticket, y seguí con la tarea anterior.
