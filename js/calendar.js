// 旬カレンダー（1〜12月の12マスを Canvas に描く）

const CAL_SEASON = "#7fa96a"; // 旬の月（薄い緑）
const CAL_OFF = "#eceee8"; // 旬でない月（灰色）
const CAL_FRAME = "#26302a"; // 今月の枠
const CAL_LABEL = "#666666"; // 月の数字
const CAL_LABEL_NOW = "#222222"; // 今月の数字

// canvas に旬の帯を描く
//   season：旬の月の配列（例 [11, 12]）、month：今月（1〜12）
//   showLabels：true なら下に 1〜12 の数字を描く（野菜画面の大きいカレンダー）
// canvas の width・height に合わせて描くので、小さい帯にも大きいカレンダーにも使える
const drawSeasonBar = (canvas, season, month, showLabels) => {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const gap = w * 0.012; // マスとマスのすき間
  const cellW = (w - gap * 11) / 12; // 1マスの幅
  const cellH = showLabels ? h * 0.62 : h; // 数字を描くときは下をあける
  const frame = Math.max(2, w * 0.006); // 今月の枠の太さ

  for (let m = 1; m <= 12; m++) {
    const x = (m - 1) * (cellW + gap);

    // マスを塗る（旬の月は緑）
    ctx.fillStyle = season.includes(m) ? CAL_SEASON : CAL_OFF;
    ctx.fillRect(x, 0, cellW, cellH);

    // 今月は枠で囲む（枠がはみ出さないよう、太さの半分だけ内側に描く）
    if (m === month) {
      ctx.strokeStyle = CAL_FRAME;
      ctx.lineWidth = frame;
      ctx.strokeRect(x + frame / 2, frame / 2, cellW - frame, cellH - frame);
    }

    // 月の数字（今月だけ太字）
    if (showLabels) {
      const size = Math.round(h * 0.2);
      ctx.font = m === month ? `bold ${size}px sans-serif` : `${size}px sans-serif`;
      ctx.fillStyle = m === month ? CAL_LABEL_NOW : CAL_LABEL;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(`${m}`, x + cellW / 2, h);
    }
  }
};
