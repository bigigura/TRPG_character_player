const GAME_DATA = {
  abilities: {
    STR: 0,
    CON: 0,
    POW: 0,
    DEX: 0,
    APP: 0,
    SIZ: 0,
    INT: 0,
    EDU: 0
  },

  statuses: {
    luck: 0,
    HP: 0,
    MP: 0,
    SAN: "0/99",
    idea: 0,
    knowledge: 0,
    MOV: 0,
    DB: "0",
    build: 0,
    indefinite: 0
  },

  skills: {},

  skillAdjustments: {},

  selectLists: {
    skillDiceSelect: [],
    skillNameSelect: []
  }
};

let loadedCharacterData = null;

function updateGameDataDisplay() {
  Object.entries(GAME_DATA.abilities).forEach(([name, value]) => {
    const element = document.getElementById(`stat${name}`);
    if (element) element.value = value;
  });

  const statusIds = {
    luck: "luck",
    HP: "hp",
    MP: "mp",
    SAN: "san",
    indefinite: "indefinite"
  };

  Object.entries(statusIds).forEach(([key, id]) => {
    const element = document.getElementById(id);
    if (element) element.value = GAME_DATA.statuses[key];
  });
}

function updateSelectLists() {
  const selectIds = {
    skillDiceSelect: "skillDiceSelect",
    skillNameSelect: "skillNameSelect"
  };

  Object.entries(selectIds).forEach(([key, id]) => {
    const select = document.getElementById(id);
    if (!select) return;

    select.replaceChildren();

    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    select.appendChild(emptyOption);

    GAME_DATA.selectLists[key].forEach(item => {
      const option = document.createElement("option");
      option.value = String(item.value);
      option.textContent = item.name;
      select.appendChild(option);
    });
  });
}

function refreshCharacterData() {
  GAME_DATA.selectLists.skillDiceSelect = [
    ...Object.entries(GAME_DATA.abilities),
    ...Object.entries(GAME_DATA.skills),
    ...Object.entries({
      幸運: GAME_DATA.statuses.luck,
      アイデア: GAME_DATA.statuses.idea,
      知識: GAME_DATA.statuses.knowledge
    })
  ].map(([name, value]) => ({ name, value }));

  GAME_DATA.selectLists.skillNameSelect = [
    ...GAME_DATA.selectLists.skillDiceSelect,
    ...Object.entries({
      HP: GAME_DATA.statuses.HP,
      MP: GAME_DATA.statuses.MP,
      SAN: GAME_DATA.statuses.SAN,
      幸運: GAME_DATA.statuses.luck,
      アイデア: GAME_DATA.statuses.idea,
      知識: GAME_DATA.statuses.knowledge
    }).map(([name, value]) => ({ name, value }))
  ];

  updateGameDataDisplay();
  updateSelectLists();
}

function addRecord(content, result = "") {
  const list = document.getElementById("recordList");
  if (!list) return;

  const row = document.createElement("tr");
  const cell = document.createElement("td");

  cell.style.whiteSpace = "pre-wrap";
  cell.style.textAlign = "left";

  const time = new Date().toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

  const firstLine = document.createElement("div");
  firstLine.textContent = `[${time}]：${content}`;
  cell.appendChild(firstLine);

  if (result) {
    const resultText = document.createElement("div");

    const match = result.match(/クリティカル|ファンブル|成功|失敗/);

    if (match) {
      const index = match.index;

      resultText.append(document.createTextNode(result.slice(0, index)));

      const coloredText = document.createElement("span");
      coloredText.textContent = match[0];
      coloredText.style.fontWeight = "bold";
      coloredText.style.color =
        match[0] === "クリティカル" ? "#AFDFE4" :
          match[0] === "ファンブル" ? "#F30100" :
            match[0] === "成功" ? "#AFDFE4" : "#949593";

      resultText.appendChild(coloredText);

      resultText.append(document.createTextNode(
        result.slice(index + match[0].length)
      ));
    } else {
      resultText.textContent = result;
    }

    cell.appendChild(resultText);
  }

  row.appendChild(cell);
  list.appendChild(row);

  const scroll = document.querySelector(".record-scroll");
  if (scroll) scroll.scrollTop = scroll.scrollHeight;
}

function loadCharacterJson(data) {
  if (!data || !Array.isArray(data.inputs)) {
    throw new Error("JSONの形式が正しくありません。");
  }

  loadedCharacterData = JSON.parse(JSON.stringify(data));
  GAME_DATA.skillAdjustments = {};
  const inputs = data.inputs;

  const toNumber = value => {
    if (value === undefined || value === null || String(value).trim() === "") return 0;

    const normalized = String(value)
      .replace(/[−ー]/g, "-")
      .replace(/,/g, "")
      .trim();

    const number = Number(normalized);
    return Number.isFinite(number) ? number : 0;
  };

  const setValue = (id, value) => {
    const element = document.getElementById(id);
    if (!element || value === undefined || value === null) return;

    element.value = String(value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  };

  setValue("characterName", inputs[0]?.value);
  setValue("characterFurigana", inputs[1]?.value);

  const abilityNames = [
    "STR", "CON", "POW", "DEX",
    "APP", "SIZ", "INT", "EDU"
  ];

  abilityNames.forEach((name, index) => {
    GAME_DATA.abilities[name] = toNumber(inputs[index + 11]?.value);
  });

  GAME_DATA.statuses.luck = toNumber(inputs[19]?.value);
  GAME_DATA.statuses.HP = toNumber(inputs[20]?.value);
  GAME_DATA.statuses.MP = toNumber(inputs[21]?.value);
  GAME_DATA.statuses.SAN = inputs[22]?.value ?? "0/99";
  GAME_DATA.statuses.indefinite = toNumber(inputs[23]?.value);
  GAME_DATA.statuses.idea = toNumber(inputs[24]?.value);
  GAME_DATA.statuses.knowledge = toNumber(inputs[25]?.value);
  GAME_DATA.statuses.MOV = toNumber(inputs[26]?.value);
  GAME_DATA.statuses.DB = inputs[27]?.value ?? "0";
  GAME_DATA.statuses.build = toNumber(inputs[28]?.value);

  GAME_DATA.skills = {};

  inputs.forEach((item, index) => {
    if (
      item?.tag !== "SELECT" ||
      !(item.className || "").includes("skill-select")
    ) return;

    const skillName = String(
      (item.selectedText || "") +
      (inputs[index + 1]?.selectedText || "") +
      (inputs[index + 2]?.value || "")
    ).trim();

    if (!skillName) return;

    const initial = toNumber(inputs[index + 3]?.value);
    const occupation = toNumber(inputs[index + 4]?.value);
    const interest = toNumber(inputs[index + 5]?.value);
    const growth = toNumber(inputs[index + 6]?.value);

    GAME_DATA.skills[skillName] =
      initial + occupation + interest + growth;
  });

  refreshCharacterData();

  if (typeof data.image === "string" && data.image.startsWith("data:image/")) {
    const preview = document.querySelector(".preview");

    if (preview) {
      preview.src = data.image;
      preview.style.display = "block";
    }
  }
}

function saveCharacterJson() {
  if (!loadedCharacterData || !Array.isArray(loadedCharacterData.inputs)) {
    alert("先にJSONを読み込んでください。");
    return;
  }

  const output = JSON.parse(JSON.stringify(loadedCharacterData));
  const inputs = output.inputs;

  const setSavedValue = (index, value) => {
    if (!inputs[index]) return;

    const oldValue = inputs[index].value;

    if (typeof oldValue === "number") {
      inputs[index].value = Number(value);
    } else if (typeof oldValue === "boolean") {
      inputs[index].value = Boolean(value);
    } else {
      inputs[index].value = String(value ?? "");
    }
  };

  // 名前・ふりがな
  setSavedValue(0, document.getElementById("characterName")?.value ?? inputs[0]?.value);
  setSavedValue(1, document.getElementById("characterFurigana")?.value ?? inputs[1]?.value);

  // 能力値
  const abilityIndexes = {
    STR: 11, CON: 12, POW: 13, DEX: 14,
    APP: 15, SIZ: 16, INT: 17, EDU: 18
  };
  Object.entries(abilityIndexes).forEach(([name, index]) => {
    setSavedValue(index, GAME_DATA.abilities[name]);
  });

  // ステータス
  const statusIndexes = {
    luck: 19, HP: 20, MP: 21, SAN: 22,
    indefinite: 23, idea: 24, knowledge: 25,
    MOV: 26, DB: 27, build: 28
  };
  Object.entries(statusIndexes).forEach(([key, index]) => {
    setSavedValue(index, GAME_DATA.statuses[key]);
  });

  // 技能の変更量は、元JSONのgrowth-pointsへ加算して保存
  const savedSkillNames = new Set();

  inputs.forEach((item, index) => {
    if (
      item?.tag !== "SELECT" ||
      !(item.className || "").includes("skill-select")
    ) return;

    const skillName = String(
      (item.selectedText || "") +
      (inputs[index + 1]?.selectedText || "") +
      (inputs[index + 2]?.value || "")
    ).trim();

    if (!skillName || savedSkillNames.has(skillName)) return;

    const adjustment = Number(GAME_DATA.skillAdjustments[skillName] || 0);
    if (!adjustment) return;

    const growthIndex = index + 6;
    const originalGrowth = Number(inputs[growthIndex]?.value || 0);
    setSavedValue(growthIndex, originalGrowth + adjustment);
    savedSkillNames.add(skillName);
  });

  // 画像はプレビューがdata URLなら保存内容へ反映
  const preview = document.querySelector(".preview");
  if (preview?.src?.startsWith("data:image/")) {
    output.image = preview.src;
  }

  // 元JSONに存在する追加項目も、同じ型のまま更新
  if (Object.prototype.hasOwnProperty.call(output, "luck")) {
    const savedLuck = inputs[19]?.value ?? output.luck;
    output.luck = typeof output.luck === "number"
      ? Number(savedLuck)
      : String(savedLuck);
  }

  const characterName = String(inputs[0]?.value || "character")
    .replace(/[\\/:*?"<>|]/g, "_");
  const blob = new Blob(
    [JSON.stringify(output, null, 2)],
    { type: "application/json" }
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${characterName}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}


function calculateExpression(expression, allowDice = false, diceResults = []) {
  const source = String(expression).replace(/\s/g, "").toLowerCase();
  if (!source) return 0;

  const tokens = source.match(
    allowDice
      ? /\d+d\d+|\d+(?:\.\d*)?|\.\d+|[()+\-*/]/g
      : /\d+(?:\.\d*)?|\.\d+|[()+\-*/]/g
  );
  if (!tokens || tokens.join("") !== source) throw new Error("式が正しくありません。");

  let position = 0;

  function parseExpression() {
    let value = parseTerm();
    while (tokens[position] === "+" || tokens[position] === "-") {
      const operator = tokens[position++];
      const right = parseTerm();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }

  function parseTerm() {
    let value = parseFactor();
    while (tokens[position] === "*" || tokens[position] === "/") {
      const operator = tokens[position++];
      const right = parseFactor();
      if (operator === "/" && right === 0) throw new Error("0で割ることはできません。");
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  }

  function parseFactor() {
    const token = tokens[position];

    if (token === "+" || token === "-") {
      position++;
      const value = parseFactor();
      return token === "-" ? -value : value;
    }

    if (token === "(") {
      position++;
      const value = parseExpression();
      if (tokens[position] !== ")") throw new Error("括弧の対応が正しくありません。");
      position++;
      return value;
    }

    const dice = allowDice ? token?.match(/^(\d+)d(\d+)$/) : null;
    if (dice) {
      position++;
      const count = Number(dice[1]);
      const sides = Number(dice[2]);
      if (count < 1 || count > 1000 || sides < 1 || sides > 1000000000) {
        throw new Error("ダイスの指定が正しくありません。");
      }
      const rolls = Array.from({ length: count }, () => Math.floor(Math.random() * sides) + 1);
      const total = rolls.reduce((sum, roll) => sum + roll, 0);
      diceResults.push(`${token} → ${rolls.join("+")}`);
      return total;
    }

    if (token === undefined || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      throw new Error("式が正しくありません。");
    }
    position++;
    return Number(token);
  }

  const result = parseExpression();
  if (position !== tokens.length || !Number.isFinite(result)) throw new Error("式が正しくありません。");
  return result;
}

function calculateAdjustment(expression) {
  try {
    return calculateExpression(expression);
  } catch (error) {
    if (error.message === "式が正しくありません。") throw new Error("ナーフ分の式が正しくありません。");
    throw error;
  }
}

function calculateGrowthAdjustment(expression, diceResults = []) {
  try {
    return calculateExpression(expression, true, diceResults);
  } catch (error) {
    if (error.message === "式が正しくありません。") throw new Error("増減値の式が正しくありません。");
    throw error;
  }
}

// SANの表示値（例: "45/99"）から現在SANだけを取り出す
function getCurrentSAN(value) {
  const match = String(value).match(/^\s*(-?\d+(?:\.\d+)?)\s*\/\s*99\s*$/);
  return match ? Number(match[1]) : NaN;
}

// SAN減少時の狂気判定
function checkSANDecrease(before, after, singleCheckLoss = 0) {
  if (!Number.isFinite(before) || !Number.isFinite(after) || after >= before) return;

  // 不定の数値を上回る状態から、その数値以下になったときに発動
  const indefiniteValue = Number(GAME_DATA.statuses.indefinite);
  if (
    Number.isFinite(indefiniteValue) &&
    indefiniteValue > 0 &&
    before > indefiniteValue &&
    after <= indefiniteValue
  ) {
    const madnessTableRoll = Math.floor(Math.random() * 10) + 1;
    addRecord(
      "[不定の狂気]（1d10）",
      `　　　　　　　→${madnessTableRoll}（表の該当項目を参照）`
    );
  }

  // 1回のSANチェックで5以上失った場合、INTロール
  if (singleCheckLoss >= 5) {
    const ideaValue = Number(GAME_DATA.statuses.idea);
    const roll = Math.floor(Math.random() * 100) + 1;
    const success = roll <= ideaValue;

    addRecord(
      `[アイデアロール]（${ideaValue}）`,
      `　　　　　　　→${roll}　${success ? "成功" : "失敗"}`
    );

    if (success) {
      const madnessTableRoll = Math.floor(Math.random() * 10) + 1;
      addRecord(
        "[一時的狂気表]（1d10）",
        `　　　　　　　→${madnessTableRoll}（表の該当項目を参照）`
      );
    }
  }
}

// HPが減少し、減少量が減少直前HPの半分以上ならCONロール
function checkHPDecrease(before, after) {
  if (!Number.isFinite(before) || !Number.isFinite(after) || after >= before) return;

  const damage = before - after;
  if (before <= 0 || damage < before / 2) return;

  const conValue = Number(GAME_DATA.abilities.CON);
  const roll = Math.floor(Math.random() * 100) + 1;
  const success = roll <= conValue;

  addRecord(
    `[ショックロール]（${conValue}）`,
    `　　　　　　　→${roll}　${success ? "成功" : "失敗"}`
  );
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("clearRecords")?.addEventListener("click", () => {
    const list = document.getElementById("recordList");
    if (list) {
      list.replaceChildren();
    }
  });

  // 行動記録をテキストファイルとして保存
  document.getElementById("saveRecordsButton")?.addEventListener("click", () => {
    const rows = Array.from(
      document.querySelectorAll("#recordList tr")
    );

    if (rows.length === 0) {
      alert("保存するログがありません。");
      return;
    }

    const logText = rows.map(row => {
      const cell = row.querySelector("td");
      if (!cell) return "";

      // 時刻の行と判定結果の行を改行で分けて保存
      return Array.from(cell.children)
        .map(line => line.textContent.trimEnd())
        .join("\n");
    }).filter(Boolean).join("\n\n");

    const now = new Date();
    const timestamp = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
      "_",
      String(now.getHours()).padStart(2, "0"),
      String(now.getMinutes()).padStart(2, "0"),
      String(now.getSeconds()).padStart(2, "0")
    ].join("");

    // BOM付きUTF-8にして、日本語が文字化けしにくいようにする
    const blob = new Blob(["\uFEFF", logText], {
      type: "text/plain;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `行動記録_${timestamp}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });

  document.querySelectorAll("[data-record-type]").forEach(button => {
    if (
      button.id === "skilldice" ||
      button.id === "growthIncreaseButton" ||
      button.id === "growthDecreaseButton" ||
      button.id === "SANdice"
    ) return;

    button.addEventListener("click", () => {
      addRecord(button.dataset.recordType, "実行");
    });
  });

  document.getElementById("skilldice")?.addEventListener("click", () => {
    const select = document.getElementById("skillDiceSelect");
    const nerfInput = document.getElementById("skillNerfInput");

    if (!select || select.value === "") {
      alert("技能・能力値を選択してください。");
      return;
    }

    const baseValue = Number(select.value);

    if (!Number.isFinite(baseValue)) {
      alert("選択した技能値が正しくありません。");
      return;
    }

    try {
      const adjustmentText = (nerfInput?.value ?? "").trim();

      let calculatedValue = baseValue;

      if (adjustmentText) {
        const startsWithOperator = /^[+\-*/]/.test(adjustmentText);

        if (startsWithOperator) {
          const operator = adjustmentText[0];
          const operand = calculateAdjustment(adjustmentText.slice(1));

          if (operator === "+") calculatedValue = baseValue + operand;
          if (operator === "-") calculatedValue = baseValue - operand;
          if (operator === "*") calculatedValue = baseValue * operand;
          if (operator === "/") {
            if (operand === 0) throw new Error("0で割ることはできません。");
            calculatedValue = baseValue / operand;
          }
        } else {
          calculatedValue = calculateAdjustment(adjustmentText);
        }
      }

      const successValue = Math.max(0, Math.floor(calculatedValue));

      const roll = Math.floor(Math.random() * 100) + 1;

      let result;

      if (roll <= 5) {
        result = "クリティカル";
      } else if (roll >= 96) {
        result = "ファンブル";
      } else {
        result = roll <= successValue ? "成功" : "失敗";
      }

      const skillName =
        select.options[select.selectedIndex]?.textContent?.trim() || "技能判定";

      addRecord(
        `[${skillName}${adjustmentText ? ` ${adjustmentText}` : ""}]（${successValue}）`,
        `　　　　　　　→${roll}　${result}`
      );

    } catch (error) {
      alert(error.message || "ナーフ分の計算に失敗しました。");
    }
  });

  document.getElementById("SANdice")?.addEventListener("click", () => {
    const successInput = document.querySelector('input[placeholder="成功"]');
    const failureInput = document.querySelector('input[placeholder="失敗"]');

    if (!successInput || !failureInput) {
      alert("成功・失敗の入力欄が見つかりません。");
      return;
    }

    const successText = successInput.value.trim();
    const failureText = failureInput.value.trim();

    let successLoss;
    let failureLoss;

    const successDiceResults = [];
    const failureDiceResults = [];

    try {
      if (!successText || !failureText) {
        throw new Error("成功・失敗の減少量を入力してください。");
      }

      successLoss = calculateGrowthAdjustment(successText, successDiceResults);
      failureLoss = calculateGrowthAdjustment(failureText, failureDiceResults);

      if (successLoss < 0 || failureLoss < 0) {
        throw new Error("減少量は0以上にしてください。");
      }
    } catch (error) {
      alert(error.message);
      return;
    }

    const match = String(GAME_DATA.statuses.SAN).match(
      /^\s*(-?\d+(?:\.\d+)?)\s*\/\s*99\s*$/
    );

    if (!match) {
      alert("SANの値が正しくありません。");
      return;
    }

    const oldSAN = Number(match[1]);

    const roll = Math.floor(Math.random() * 100) + 1;

    const success = roll <= oldSAN;
    const loss = success ? successLoss : failureLoss;

    const newSAN = oldSAN - loss;
    GAME_DATA.statuses.SAN = `${newSAN}/99`;

    const skillDiceSelect = document.getElementById("skillDiceSelect");
    const skillNameSelect = document.getElementById("skillNameSelect");

    const diceIndex = skillDiceSelect?.selectedIndex ?? 0;
    const nameIndex = skillNameSelect?.selectedIndex ?? 0;

    refreshCharacterData();

    if (skillDiceSelect) skillDiceSelect.selectedIndex = diceIndex;
    if (skillNameSelect) skillNameSelect.selectedIndex = nameIndex;

    const diceResults = success ? successDiceResults : failureDiceResults;
    const lossLog = diceResults.length ? diceResults.join("、") : `${loss * -1}`;

    addRecord(
      `[SANチェック]　(${oldSAN})`,
      `　　　　　　　→${roll}　${success ? "成功" : "失敗"}　SAN ${oldSAN} → ${newSAN}　<${lossLog}>`
    );

    checkSANDecrease(oldSAN, newSAN, loss);
  });

  // その他の成功値判定
  document.getElementById("otherDice")?.addEventListener("click", () => {
    const successInput = document.getElementById("otherSuccessValue");
    const memoInput = document.getElementById("otherMemo");

    const successText = successInput.value.trim();
    const memo = memoInput.value.trim();

    if (successText === "") {
      alert("成功値を入力してください。");
      return;
    }

    const successValue = Number(successText);

    if (!Number.isFinite(successValue)) {
      alert("成功値は数値で入力してください。");
      return;
    }

    const roll = Math.floor(Math.random() * 100) + 1;

    let result;

    if (roll <= 5) {
      result = "クリティカル";
    } else if (roll >= 96) {
      result = "ファンブル";
    } else {
      result = roll <= Math.floor(successValue) ? "成功" : "失敗";
    }

    addRecord(
      `${memo ? `[${memo}]` : ""}（${successValue}）`,
      `　　　　　　　→${roll}　${result}`
    );
  });

  function applyGrowthChange(direction) {
    const select = document.getElementById("skillNameSelect");
    const input = document.querySelector(
      'input[placeholder="値"]'
    );

    if (!select || !input) {
      alert("必要な入力欄が見つかりません。");
      return;
    }

    if (select.selectedIndex <= 0) {
      alert("変更する項目を選択してください。");
      return;
    }

    const adjustmentText = input.value.trim();

    if (adjustmentText === "") {
      alert("増減値を入力してください。");
      return;
    }

    let adjustment;

    try {
      adjustment = calculateGrowthAdjustment(adjustmentText);
    } catch (error) {
      alert(error.message);
      return;
    }

    adjustment = Math.abs(adjustment) * direction;

    const item =
      GAME_DATA.selectLists.skillNameSelect[select.selectedIndex - 1];

    if (!item) {
      alert("選択項目のデータが見つかりません。");
      return;
    }

    const oldValue = item.value;
    let newValue;

    if (item.name === "SAN") {
      const match = String(item.value).match(
        /^\s*(-?\d+(?:\.\d+)?)\s*\/\s*99\s*$/
      );

      if (!match) {
        alert("SANの値が「数値/99」の形式ではありません。");
        return;
      }

      newValue = `${Number(match[1]) + adjustment}/99`;

      GAME_DATA.statuses.SAN = newValue;
    } else {
      const currentValue = Number(item.value);

      if (!Number.isFinite(currentValue)) {
        alert("選択した項目の値が数値ではありません。");
        return;
      }

      newValue = currentValue + adjustment;

      if (Object.hasOwn(GAME_DATA.abilities, item.name)) {
        GAME_DATA.abilities[item.name] = newValue;
      } else if (Object.hasOwn(GAME_DATA.skills, item.name)) {
        GAME_DATA.skills[item.name] = newValue;
        GAME_DATA.skillAdjustments[item.name] =
          (GAME_DATA.skillAdjustments[item.name] || 0) + adjustment;
      } else {
        const statusNames = {
          HP: "HP",
          MP: "MP",
          "幸運": "luck",
          "アイデア": "idea",
          "知識": "knowledge",
          MOV: "MOV",
          DB: "DB",
          "ビルド": "build"
        };

        const statusKey = statusNames[item.name];

        if (statusKey) {
          GAME_DATA.statuses[statusKey] = newValue;
        }
      }
    }

    item.value = newValue;

    const hasDice = /\d+d\d+/i.test(adjustmentText);
    const changeType = direction === 1 ? "増加" : "減少";

    if (hasDice) {
      addRecord(`[${item.name}${changeType}]　${oldValue} → ${newValue}　<(${adjustmentText}) → ${adjustment >= 0 ? "+" : ""}${adjustment}>`);
    } else {
      addRecord(`[${item.name}${changeType}]　${oldValue} → ${newValue}　<${adjustment >= 0 ? "+" : ""}${adjustment}>`);
    }

    // SAN・HPの減少時だけ、自動判定を実行
    if (item.name === "SAN") {
      const oldSAN = getCurrentSAN(oldValue);
      const newSAN = getCurrentSAN(newValue);
      checkSANDecrease(oldSAN, newSAN);
    } else if (item.name === "HP") {
      checkHPDecrease(Number(oldValue), Number(newValue));
    }

    const selectedIndex = select.selectedIndex;

    refreshCharacterData();

    select.selectedIndex = selectedIndex;
  };

  document.getElementById("growthIncreaseButton")
    ?.addEventListener("click", () => applyGrowthChange(1));

  document.getElementById("growthDecreaseButton")
    ?.addEventListener("click", () => applyGrowthChange(-1));

  const jsonButton = document.getElementById("loadJsonButton");
  const jsonInput = document.getElementById("jsonFileInput");
  jsonButton?.addEventListener("click", () => jsonInput?.click());
  jsonInput?.addEventListener("change", async () => {
    const file = jsonInput.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      loadCharacterJson(data);
    } catch (error) {
      console.error(error);
      alert("JSONの読み込みに失敗しました。ファイル形式を確認してください。");
    }
    jsonInput.value = "";
  });
  document.getElementById("saveJsonButton")?.addEventListener("click", saveCharacterJson);

});
