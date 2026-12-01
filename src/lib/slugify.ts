// Транслітерація українського тексту в slug для URL за офіційною схемою
// (постанова КМУ № 55 від 27.01.2010): «Сухий корм для котів» → «sukhyi-korm-dlia-kotiv».

const LETTERS: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z",
  и: "y", і: "i", ї: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p",
  р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh",
  щ: "shch", ю: "iu", я: "ia", ь: "", "'": "", "’": "", ʼ: "",
};

// На початку слова є, ї, й, ю, я передаються інакше: «Юрій» → «yurii», «Їжак» → «yizhak»
const WORD_START: Record<string, string> = { є: "ye", ї: "yi", й: "y", ю: "yu", я: "ya" };

function transliterateWord(word: string): string {
  let result = "";
  for (let i = 0; i < word.length; i++) {
    const char = word[i];
    // «зг» → «zgh», щоб не плутати з «ж» (zh): «Згорани» → «Zghorany»
    if (char === "г" && word[i - 1] === "з") {
      result += "gh";
      continue;
    }
    if (i === 0 && char in WORD_START) {
      result += WORD_START[char];
      continue;
    }
    result += char in LETTERS ? LETTERS[char] : char;
  }
  return result;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .split(/\s+/)
    .map(transliterateWord)
    .join("-")
    .replace(/[^a-z0-9]+/g, "-") // усе, що не латиниця чи цифра, — роздільник
    .replace(/^-+|-+$/g, "");
}
