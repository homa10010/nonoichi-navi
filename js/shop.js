// 店1件を表すクラス

class Shop {
  constructor(data) {
    this.id = data.id;
    this.type = data.type; // "直売所" か "スーパー"
    this.name = data.name;
    this.address = data.address;
    this.lat = data.lat; // 緯度
    this.lng = data.lng; // 経度
    this.hoursText = data.hoursText;
    this.closedText = data.closedText;
    this.tel = data.tel;
    this.parking = data.parking;
    this.intro = data.intro;
    this.sellsVeg = data.sellsVeg; // true なら地元の野菜を売っている店
    this.items = data.items || []; // 確認した野菜（県のデータの店は空）
    this.checkedText = data.checkedText || ""; // 確認した時期
  }

  // 位置が分かる店なら true
  hasLocation() {
    return this.lat !== null && this.lng !== null;
  }

  // (lat, lng) からこの店までの直線距離（km）を三平方の定理で求める
  distanceKm(lat, lng) {
    const KM_PER_DEG = 111; // 緯度1度の長さ（約111km）
    // 経度1度の長さは北へ行くほど短くなるので cos をかける
    const lngKm = KM_PER_DEG * Math.cos((lat * Math.PI) / 180);

    const dy = (this.lat - lat) * KM_PER_DEG; // 南北の距離
    const dx = (this.lng - lng) * lngKm; // 東西の距離
    return Math.sqrt(dx * dx + dy * dy);
  }

  // id の野菜を売っていることを確認した店なら true
  hasVeg(vegId) {
    return this.items.some((item) => item.vegId === vegId);
  }
}
