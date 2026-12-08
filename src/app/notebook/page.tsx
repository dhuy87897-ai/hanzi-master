import { Notebook } from "@/components/notebook/Notebook";

export const metadata = { title: "Sổ từ vựng · Hanzi Master" };

export default function NotebookPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 lg:py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Sổ từ vựng</h1>
        <p className="mt-1 text-ink-500">
          Lưu lại những từ bạn muốn ôn lại, rồi luyện nhanh bằng thẻ ghi nhớ.
        </p>
      </header>

      <Notebook />
    </div>
  );
}
