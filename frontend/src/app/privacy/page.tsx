import Link from "next/link";
import type { Metadata } from "next";

// REVIEW REQUIRED: this is an editable draft, not a verified legal policy.
export const metadata: Metadata = { title: "Privacy Policy | MILA GLOBAL", robots: { index: false, follow: false } };

export default function LegalPage() {
  const sections = [
  {
    "en": "Information you submit",
    "vi": "Thông tin bạn gửi",
    "bodyEn": "When you use our contact form, you may provide your name, email address, company, phone number, country and a message. We use these details to respond to your inquiry and communicate about the requested products or services.",
    "bodyVi": "Khi sử dụng biểu mẫu liên hệ, bạn có thể cung cấp họ tên, email, công ty, số điện thoại, quốc gia và nội dung liên hệ. Chúng tôi dùng các thông tin này để phản hồi yêu cầu và trao đổi về sản phẩm hoặc dịch vụ bạn quan tâm."
  },
  {
    "en": "Site operations",
    "vi": "Vận hành website",
    "bodyEn": "The website uses technical information necessary to operate and protect its services. Administrator authentication uses an HttpOnly cookie.",
    "bodyVi": "Website sử dụng thông tin kỹ thuật cần thiết để vận hành và bảo vệ dịch vụ. Đăng nhập quản trị sử dụng cookie HttpOnly."
  },
  {
    "en": "Your questions",
    "vi": "Câu hỏi về dữ liệu",
    "bodyEn": "For questions about personal data, contact MILA GLOBAL using the contact page. Additional details about data storage, retention, third parties and your rights must be confirmed before this page is approved for publication.",
    "bodyVi": "Nếu có câu hỏi về dữ liệu cá nhân, vui lòng liên hệ MILA GLOBAL qua trang Liên hệ. Thông tin về nơi lưu trữ, thời hạn lưu, bên thứ ba và quyền của bạn cần được xác nhận trước khi trang này được phê duyệt công bố."
  }
];
  return (
    <main style={{ minHeight: "100vh", background: "#f8fafc", color: "#17233a", padding: "clamp(24px, 5vw, 76px) 18px" }}>
      <article style={{ margin: "0 auto", maxWidth: 850, lineHeight: 1.75 }}>
        <Link href="/" style={{ color: "#214f84" }}>MILA GLOBAL / Home / Trang chủ</Link>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 50px)", marginTop: 30 }}>{"Privacy Policy"} / {"Chính sách quyền riêng tư"}</h1>
        <p style={{ padding: "14px 18px", borderLeft: "4px solid #a96920", background: "#fff6e8" }}>
          Draft for business/legal review. Requires approval before publication. / Bản dự thảo cần được doanh nghiệp hoặc bộ phận pháp lý phê duyệt trước khi công bố.
        </p>
        {sections.map((section) => (
          <section key={section.en} style={{ marginTop: 36 }}>
            <h2 style={{ fontSize: 24, marginBottom: 8 }}>{section.en} / {section.vi}</h2>
            <p><><span>{section.bodyEn}</span><span style={{ display: "block", marginTop: 8 }}>{section.bodyVi}</span></></p>
          </section>
        ))}
        <p style={{ marginTop: 42 }}><Link href="/contact" style={{ color: "#214f84" }}>{"Contact us"} / {"Liên hệ"}</Link></p>
      </article>
    </main>
  );
}
