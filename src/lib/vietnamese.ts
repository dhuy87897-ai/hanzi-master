/**
 * Tien ich xu lý chuoi tieng Viet.
 *
 * Nguoi dung Viet hay go tieng Viet khong dau ("hoc", "nuoc", "dien") khi
 * tim kiem nghia cua tu. Vì vậy bo du lieu HSK sinh them truong "viPlain":
 * nghĩa tieng Viet đã bỏ dấu và bỏ khoảng trắng.
 */

/**
 * Bỏ dấu tiếng Việt (giữ nguyên độ dài chuỗi, trừ ký tự đ/Đ được đổi thành d/D).
 *
 * "Học sinh" -> "hoc sinh", "Đường" -> "duong", "Tiếng Việt" -> "tieng viet".
 */
export function stripVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/** Bỏ dấu tiếng Việt và bỏ khoảng trắng — dạng dùng để so khớp nhanh. */
export function flattenVietnamese(input: string): string {
  return stripVietnamese(input).replace(/\s+/g, "");
}
