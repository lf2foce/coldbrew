/**
 * Giới hạn tần suất trong bộ nhớ cho trang chat thử CÔNG KHAI (không đăng nhập).
 *
 * Mỗi lượt chat là một lần gọi model tốn tiền, nên ai cũng gọi được thì phải có trần:
 * theo trình duyệt, theo IP, theo phút và cả hệ thống. Bộ đếm nằm trong tiến trình —
 * khởi động lại thì về 0. Chấp nhận được cho bản thử một container; muốn bền hơn thì
 * chuyển sang Redis.
 */
export function makeLimiter(now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  let lanDon = 0;

  /** true = cho qua và ghi nhận một lượt; false = đã quá `max` lượt trong `windowMs`. */
  return function allow(key: string, max: number, windowMs: number): boolean {
    const t = now();
    const gan = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
    if (gan.length >= max) {
      hits.set(key, gan);
      return false;
    }
    gan.push(t);
    hits.set(key, gan);
    // Dọn khoá cũ để Map không phình mãi khi có nhiều người lạ ghé qua.
    if (++lanDon % 500 === 0 && hits.size > 5000) {
      for (const [k, v] of hits) if (v.length === 0 || t - v[v.length - 1] > 86_400_000) hits.delete(k);
    }
    return true;
  };
}
