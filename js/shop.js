// 店1件を表すクラス

class Shop {
  constructor(data) {
    this.id = data.id;
    this.type = data.type; // "直売所" か "スーパー"
    this.source = data.source; // "pref"（県のデータ）か "own"（自分たちで取材）
    this.name = data.name;
    this.address = data.address;
    this.lat = data.lat;
    this.lng = data.lng;
    this.season = data.season;
    this.hoursText = data.hoursText;
    this.open = data.open;
    this.close = data.close;
    this.closedText = data.closedText;
    this.closedDays = data.closedDays;
    this.tel = data.tel;
    this.parking = data.parking;
    this.toilet = data.toilet;
    this.intro = data.intro;

    // ここから下は自分たちで取材した店（shops.json）だけにある項目。県のデータには無いので空にする
    this.items = data.items || []; // 買える野菜の id（例 ["kiwi", "yacon"]）
    this.sns = data.sns || {}; // { site: "公式サイトのURL", instagram: "InstagramのURL" }
    this.checkedAt = data.checkedAt || ""; // 確認した年月（例 "2026-12"）
    this.photo = data.photo || ""; // 自分たちで撮った写真のファイル名
  }

  // tel: リンク用の数字だけの電話番号（無いときは ""）
  // 「(0767)84-8077 (9:00~17:00)」のように後ろに説明が付く店があるので、最初の空白までを見る
  telNumber() {
    let digits = "";
    for (const c of this.tel) {
      if (c === " ") {
        break;
      }
      if ("0123456789".includes(c)) {
        digits += c;
      }
    }
    return digits;
  }

  // 駐車場の文。数字だけなら「30台」、空なら「情報なし」、それ以外はそのまま
  parkingText() {
    if (this.parking === "") {
      return "情報なし";
    }
    if (String(Number(this.parking)) === this.parking) {
      return `${this.parking}台`;
    }
    return this.parking;
  }

  // "2026-12" → "2026年12月"
  checkedText() {
    return `${this.checkedAt.slice(0, 4)}年${Number(this.checkedAt.slice(5, 7))}月`;
  }

  // 緯度・経度があれば true（無い店は地図と近い順に出さない）
  hasLocation() {
    return this.lat !== null && this.lng !== null;
  }

  // (lat, lng) からこの店までの距離（km）
  // 地球を半径 6371km の球とみなし、2点を結ぶ球面上の最短距離を求める（ハーバーサイン公式）
  distanceKm(lat, lng) {
    const R = 6371; // 地球の半径（km）
    const toRad = (deg) => (deg * Math.PI) / 180; // 度をラジアンに直す

    const dLat = toRad(this.lat - lat); // 緯度の差
    const dLng = toRad(this.lng - lng); // 経度の差

    // a：2点の間の角度の半分の sin を2乗したもの（経度の差は緯度が高いほど短くなるので cos をかける）
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat)) * Math.cos(toRad(this.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

    // c：地球の中心から見た2点の間の角度（ラジアン）。半径をかけると弧の長さ＝距離になる
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // date の時点で営業中か調べる
  // 戻り値 { state, label, text }
  //   state：open（営業中）/ closed（営業時間外）/ holiday（定休日）/ check（時間を確認）
  //   label：状態の文字、text：その横に出す文
  getStatus(date) {
    // 時間か定休日の情報が無い店は判定しない
    if (this.open === null || this.close === null || this.closedDays === null) {
      return { state: "check", label: "時間を確認", text: this.hoursText };
    }

    // 定休日の曜日（日曜 = 0）。祝日は判定しない
    if (this.closedDays.includes(date.getDay())) {
      return { state: "holiday", label: "定休日", text: this.closedText };
    }

    // 時刻を「0時からの分」に直して比べる
    const now = date.getHours() * 60 + date.getMinutes();
    if (Shop.toMinutes(this.open) <= now && now < Shop.toMinutes(this.close)) {
      return { state: "open", label: "営業中", text: `${Shop.toTimeText(this.close)}まで` };
    }
    return { state: "closed", label: "営業時間外", text: this.hoursText };
  }

  // "08:30" → 510（0時からの分）。時刻はいつも「2けた:2けた」
  static toMinutes(time) {
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  }

  // "08:30" → "8:30"（先頭の0をとる）
  static toTimeText(time) {
    return `${Number(time.slice(0, 2))}:${time.slice(3, 5)}`;
  }
}
