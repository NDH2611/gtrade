import Link from "next/link";
import type { Metadata } from "next";

// REVIEW REQUIRED: this is an editable draft, not a verified legal policy.
export const metadata: Metadata = { title: "Terms of Use | MILA GLOBAL", robots: { index: false, follow: false } };

export default function LegalPage() {
  const sections = [
  {
    "en": "Website information",
    "vi": "Thông tin trên website",
    "bodyEn": "Information about products, services and availability is provided for general business inquiry and may change. It does not constitute a binding quotation or sales agreement.",
    "bodyVi": "Thông tin về sản phẩm, dịch vụ và tình trạng cung cấp dành cho mục đích tìm hiểu kinh doanh và có thể thay đổi. Đây không phải báo giá hay hợp đồng mua bán có giá trị ràng buộc."
  },
  {
    "en": "Acceptable use",
    "vi": "Sử dụng phù hợp",
    "bodyEn": "Do not attempt unauthorized access, interfere with the website, or submit misleading or unlawful inquiries.",
    "bodyVi": "Không truy cập trái phép, gây gián đoạn website hoặc gửi yêu cầu sai lệch hay trái pháp luật."
  },
  {
    "en": "Contact",
    "vi": "Liên hệ",
    "bodyEn": "For questions about this website or its terms, use the contact page. Legal entity details, applicable law and final liability provisions require business/legal approval.",
    "bodyVi": "Nếu có câu hỏi về website hoặc điều khoản, vui lòng dùng trang Liên hệ. Thông tin pháp nhân, luật áp dụng và điều khoản trách nhiệm cuối cùng cần được doanh nghiệp hoặc bộ phận pháp lý phê duyệt."
  }
];
  return (
    <main style={{ minHeight: "100vh", background: "#f8fafc", color: "#17233a", padding: "clamp(24px, 5vw, 76px) 18px" }}>
      <article style={{ margin: "0 auto", maxWidth: 850, lineHeight: 1.75 }}>
        <Link href="/" style={{ color: "#214f84" }}>MILA GLOBAL / Home / Trang chủ</Link>
        <h1 style={{ fontSize: "clamp(32px, 5vw, 50px)", marginTop: 30 }}>{"Terms of Use"} / {"Điều khoản sử dụng"}</h1>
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
