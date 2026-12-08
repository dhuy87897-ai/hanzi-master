import { describe, expect, it } from "vitest";

import { flattenVietnamese, stripVietnamese } from "@/lib/vietnamese";

describe("stripVietnamese", () => {
  it("bo dau thanh va giu nguyen chu cai", () => {
    expect(stripVietnamese("Xin chào")).toBe("xin chao");
    expect(stripVietnamese("cảm ơn")).toBe("cam on");
    expect(stripVietnamese("nguyễn")).toBe("nguyen");
  });

  it("doi chu d co dau thanh rieng", () => {
    expect(stripVietnamese("Đường")).toBe("duong");
    expect(stripVietnamese("đồ")).toBe("do");
  });

  it("bo dau phu (nh, ng, tr, u, i) va dau nang", () => {
    expect(stripVietnamese("người")).toBe("nguoi");
    expect(stripVietnamese("tiếng")).toBe("tieng");
    expect(stripVietnamese("nguyệt")).toBe("nguyet");
  });

  it("khong doi chuoi rong", () => {
    expect(stripVietnamese("")).toBe("");
    expect(stripVietnamese("   ")).toBe("   ");
  });
});

describe("flattenVietnamese", () => {
  it("bo ca dau va khoang trang", () => {
    expect(flattenVietnamese("học sinh")).toBe("hocsinh");
    expect(flattenVietnamese("  đường, con đường ")).toBe("duong,conduong");
  });

  it("khac nhau giua hai cach bo dau", () => {
    expect(flattenVietnamese("Học Sinh")).toBe(flattenVietnamese("học sinh"));
  });
});
