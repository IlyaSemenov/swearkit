# swearkit: поиск мата и нецензурной лексики

swearkit находит мат и брань в тексте и заменяет их звёздочками.
Он понимает словоформы, составные слова и привычные способы замаскировать ругательство.

Проверяются только целые слова, поэтому `Себастьян`, `педикюр` или `assistant` бранью не считаются.
Растянутые слова вроде `сууука` и латинские буквы вместо русских, как в `xyй`, тоже распознаются.
Поддержка русского языка — порт [russian-profanity](https://github.com/IlyaSemenov/russian-profanity).

## Установка

```sh
npm install swearkit
```

## Использование

Создайте детектор для нужных языков в отдельном модуле и импортируйте функции оттуда:

```ts
// profanity.ts
import { createDetector } from "swearkit"
import { en, ru } from "swearkit/locales"

export const { hasProfanity, findProfanity, censorProfanity } = createDetector([en, ru])
```

```ts
import { censorProfanity, findProfanity, hasProfanity } from "./profanity"

censorProfanity("Я заебался. Fuck this shit!") // "Я ********. **** this ****!"
hasProfanity("Себастьян, подстрахуй меня") // false
findProfanity("Начальник заеба́л своими отчётами") // { word: "заеба́л", index: 10, level: "strong", locale: "ru" }
```

Ругательства делятся на три уровня: `mild`, `moderate` и `strong`.
Опция `allow` разрешает указанный уровень и всё, что мягче:

```ts
const { censorProfanity } = createDetector([ru], { allow: "moderate" })

censorProfanity("Ну и жопа, сука, пиздец") // "Ну и жопа, сука, ******"
```

Подробная документация — на английском, в [README.md](README.md): там описаны все функции и уровни, поддерживаемые среды, ограничения и сравнение с другими пакетами.
