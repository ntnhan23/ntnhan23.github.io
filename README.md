# NAHN | Portfolio "Hẻm Sài Gòn"

Portfolio và blog cá nhân với một con hẻm Sài Gòn vẽ bằng nét: ban đêm nền xanh navy và ánh đèn vàng, ban ngày nền giấy kem.
Dự án dùng React + Vite, mọi trang được render sẵn thành HTML tĩnh lúc build, blog viết bằng Markdown.

---

## Tính năng nổi bật

- **Cảnh phố vẽ tay**: bấm vào cửa sổ để bật tắt đèn, bóng phản chiếu dưới đường đổi theo.
- **Đổi sáng tối**: theme mới lan ra từ nút bấm, lựa chọn được nhớ cho lần sau.
- **Rating trực tiếp**: Codeforces và LeetCode tự cập nhật; VNOJ và AtCoder sửa tay trong `src/partials/intro.html`.
- **Blog Markdown**: chữ Libertinus kiểu Typst/LaTeX, công thức KaTeX, khối code C++ có màu, số dòng và nút Copy, mục lục tự sinh.

## SEO

Mỗi trang được render sẵn kèm tiêu đề, mô tả, link chuẩn (canonical), thẻ chia sẻ (Open Graph) và dữ liệu có cấu trúc (hồ sơ cá nhân ở trang chủ, `BlogPosting` ở từng bài). Lúc build còn sinh `sitemap.xml` và `rss.xml`. Với bài viết, mô tả trên Google lấy từ dòng `summary` trong frontmatter, nên hãy viết `summary` thành một câu có đủ từ khoá người ta sẽ tìm.

Mỗi lần push lên `main`, sau khi deploy xong, workflow tự gửi link bài mới hoặc bài vừa sửa cho các công cụ tìm kiếm dùng IndexNow (Bing, Yandex...) bằng `scripts/indexnow.mjs`. Google không nhận kiểu báo này: Google tự tìm bài mới qua `sitemap.xml`, muốn nhanh hơn thì dán link bài vào URL inspection trong Search Console rồi bấm Request indexing.

## Viết bài: khối và tô sáng

Bài viết dùng một kiểu đọc duy nhất, giống tài liệu LaTeX/Typst (chữ Libertinus, công thức KaTeX). Khối có khung viền đậm bo góc và nhãn viết tay nằm trên mép, tag là viên tròn viền màu, cả sáng lẫn tối.

```markdown
> [!def] Định nghĩa
> - **Merge conflict**: hai người sửa cùng một đoạn code.

> [!idea]
> Chỉ cần đếm số bóng vàng và số bóng đỏ.

Đây là ==chữ được tô vàng==.
```

- Loại khối và màu mặc định: `def` tím, `note` xanh dương, `idea` xanh lá, `tip` xanh ngọc, `warn` đỏ, `ex` cam, `key` vàng.
- Muốn tự chọn màu thì thêm sau dấu `|`: `> [!def|pink]`, `> [!Câu hỏi|orange]`. Màu có: yellow, green, blue, purple, pink, orange, red, teal, gray.
- Chữ sau `[!loại]` là nhãn của khối; bỏ trống thì dùng nhãn mặc định theo ngôn ngữ bài. Ghi chữ khác trong ngoặc, ví dụ `> [!Nhận xét]`, thì chữ đó thành nhãn.
- Tô sáng: `==chữ==` màu vàng, `=={green}chữ==` chọn màu khác (cùng bảng màu ở trên).
- Dòng `- Tag: BFS, DP` thành các thẻ bo tròn, mỗi tag một màu cố định.
- Một dấu `>` bình thường cũng thành khối "Ghi chú" màu xanh dương.
- Dòng bắt đầu bằng `**ĐPT**` hoặc `**Complexity**` tự được tô nổi.

## Sửa nội dung ở đâu

| Muốn sửa | File |
| --- | --- |
| Menu trên cùng | `src/partials/nav.html` |
| Phần đầu trang và cảnh phố | `src/partials/hero.html` |
| Câu giới thiệu, danh sách judge | `src/partials/intro.html` |
| Huy chương, dự án, tech stack | `src/partials/milestones.html`, `work.html`, `stack.html` |
| Phần liên hệ cuối trang | `src/partials/footer.html` |
| Màu sắc, hiệu ứng | `src/styles/site.css` (giao diện chung), `src/styles/pages.css` (blog, bài viết) |
| Hành vi (đổi theme, bật đèn, rating) | `src/lib/site.js` |
| Tiêu đề, mô tả hiện trên Google và khi chia sẻ link | `src/lib/seo.js` (ảnh xem trước: `public/og.png`) |

---

## 🛠 Cách Viết Bài Blog Mới (Markdown Guide)

Hệ thống Blog được tự động hóa hoàn toàn. Bạn **không cần viết code React** để thêm bài mới. 

### Bước 1: Tạo file Markdown
Đi tới thư mục `src/posts/`. Tạo một tệp mới có đuôi là `.md`.
*(Ví dụ: `src/posts/huong-dan-giai-toan.md` sẽ tạo ra link `/blog/huong-dan-giai-toan`).*

### Bước 2: Thêm Meta Data (Frontmatter)
Để Web nhận diện được tên bài, tác giả và ngày viết, COPY đoạn khung khai báo sau và DÁN lên trên cùng của file `.md` vừa tạo:

```markdown
---
title: "Nhập Tên Bài Viết Của Bạn Vào Đây"
date: "2026-06-01"
author: "Thanh Nhan"
tags: "Competitive Programming"
summary: "Nói ngắn gọn về nội dung bài viết để nó hiện ở ngoài danh sách..."
---

(Bắt đầu viết bài từ dòng này...)
Bạn cứ dùng `# H1`, `## H2` hoặc tuỳ ý như một file Text bình thường.
```

### Bước 3: Chèn Cửa Sổ Code (Code Block)
Để chèn code (C++ được tô màu, ngôn ngữ khác hiện chữ thường kèm số dòng và nút Copy). Bạn cứ đặt code vào giữa cặp 3 dấu backticks quen thuộc (kèm tên ngôn ngữ). Hệ thống sẽ tự động vẽ một cái **Khung Cửa Sổ Mac OS** bọc lấy đoạn Code siêu đỉnh!

````markdown
```cpp
#include <iostream>
using namespace std;

int main() {
    cout << "NAHN" << endl;
    return 0;
}
```
````

### Bước 4: Chèn hình minh hoạ vẽ tay (không bắt buộc)
Đặt file SVG vào `src/posts/figures/` rồi chèn như một ảnh bình thường, phần chữ trong ngoặc vuông là chú thích:

```markdown
![Hình 1. Ba trạng thái của một bóng đèn.](figures/den-trang-thai.svg)
```

Hình được vẽ thẳng vào trang nên tự đổi màu theo theme sáng tối.

### Bước 5: Deploy (Cập nhật lên Web)
Sau khi viết xong file `.md`, bạn chỉ cần Push Code lên Github. Hệ thống **Gihub Actions** sẽ tự động build lại toàn bộ Web và cập nhật bài viết mới lên cho bạn.

---

## 🚀 Chạy thử ở môi trường Local

Cài đặt Dependency:
```bash
npm install
```

Khởi chạy Server:
```bash
npm run dev
```

Truy cập `http://localhost:5173` để chạy thử Web.
