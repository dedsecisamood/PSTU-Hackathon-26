import { site } from "@/lib/site";

export const metadata = { title: "Privacy Policy" };

/**
 * Plain-language privacy policy written from the e-Report plan.
 * TODO(before real patient data): have a Bangladeshi lawyer review this against
 * the Personal Data Protection Ordinance 2025 (as amended Feb 2026). See README.
 */
export default function Privacy() {
  return (
    <article className="container-x max-w-[760px] py-14 sm:py-20 [&_h2]:mt-10 [&_h2]:text-[22px] [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-3 [&_p]:text-[16.5px] [&_p]:leading-relaxed [&_p]:text-ink-2 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:text-[16.5px] [&_ul]:text-ink-2">
      <h1 className="h-display text-[40px] sm:text-[48px]">Privacy Policy</h1>
      <p className="!text-muted">Plain-language version. Last updated November 2026.</p>

      <h2>The short version</h2>
      <ul>
        <li>Your health record belongs to you.</li>
        <li>Nobody sees your full history unless you give them a one-time code.</li>
        <li>Your card shows only the emergency information you choose.</li>
        <li>Every view of your record is logged, and you can see the log.</li>
        <li>We store files encrypted, on servers in Bangladesh.</li>
        <li>We never sell your data.</li>
        <li>e-Report does not give medical advice.</li>
      </ul>

      <h2>What we collect</h2>
      <ul>
        <li>Your mobile number, name, date of birth and sex, so labs can send you the right reports.</li>
        <li>Reports that partner labs send to you, and documents you add yourself.</li>
        <li>Emergency information you choose to add: blood group, allergies, medicines, long-term conditions and an emergency contact.</li>
        <li>A log of who opened your record or card, and when.</li>
      </ul>
      <p>We do not ask for your National ID number.</p>

      <h2>Who can see what</h2>
      <ul>
        <li><strong>You</strong> see everything in your record.</li>
        <li><strong>A doctor</strong> sees your full history only after you give them a one-time code. Access ends on its own after a short time, or when you cancel it.</li>
        <li><strong>Anyone who scans your card</strong> sees only the emergency fields you switched on. Nothing else.</li>
        <li><strong>A partner lab</strong> can send reports to you only after you confirm with a code sent to your phone. A lab cannot read your other reports.</li>
        <li><strong>e-Report staff</strong> do not read your reports. A small number of engineers can access the systems for maintenance and security, and that access is logged.</li>
      </ul>

      <h2>SMS messages</h2>
      <p>Our SMS messages only tell you that a report is ready, or give you a code. They never include a test name or a result.</p>

      <h2>How we protect your data</h2>
      <ul>
        <li>Report files are encrypted before they are stored.</li>
        <li>Data is hosted in Bangladesh.</li>
        <li>Codes and session keys are stored only as secure hashes.</li>
        <li>An independent security test is done before real patient data is used.</li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>Delete any document at any time.</li>
        <li>Mark a report “not mine” if it was sent to you by mistake.</li>
        <li>Block your card and get a new one.</li>
        <li>Delete your whole e-Report from Settings. Your reports are removed from our servers.</li>
      </ul>

      <h2>Sharing with other companies</h2>
      <p>
        We do not sell or rent your data. If we later work with telemedicine or insurance partners, they will see your records only when you approve
        it, every time.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about your data? {site.supportEmail ? <a className="text-brand" href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a> : "Ask at any partner lab and they will pass your question to us."}
      </p>
    </article>
  );
}
