export const metadata = { title: "Terms of Use" };

/** TODO(before launch): legal review. See README launch checklist. */
export default function Terms() {
  return (
    <article className="container-x max-w-[760px] py-14 sm:py-20 [&_h2]:mt-10 [&_h2]:text-[22px] [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-3 [&_p]:text-[16.5px] [&_p]:leading-relaxed [&_p]:text-ink-2 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:text-[16.5px] [&_ul]:text-ink-2">
      <h1 className="h-display text-[40px] sm:text-[48px]">Terms of Use</h1>
      <p className="!text-muted">Plain-language version. Last updated November 2026.</p>

      <h2>What e-Report is</h2>
      <p>
        e-Report is a place to receive, keep and share your medical reports. Partner labs and clinics send reports to you, and you can add your own
        documents.
      </p>

      <h2>What e-Report is not</h2>
      <ul>
        <li>e-Report does not diagnose, treat or give medical advice.</li>
        <li>It does not replace your doctor or the original report from the lab.</li>
        <li>In an emergency, call for medical help first.</li>
      </ul>

      <h2>Your account</h2>
      <ul>
        <li>Use your own mobile number, or the number of a family member who agrees to manage your record.</li>
        <li>One number can hold up to 3 people. Add someone only with their permission, or as their parent or carer.</li>
        <li>Keep your codes private. Never share a login code. Share a doctor code only with the doctor in front of you.</li>
      </ul>

      <h2>Reports from labs</h2>
      <p>
        The lab that sends a report is responsible for its content. If a report is not yours, mark it “not mine” in the app and we will tell the lab.
      </p>

      <h2>Free plan</h2>
      <p>Patients use e-Report for free. The free plan keeps about 20 documents.</p>

      <h2>Ending your account</h2>
      <p>You can delete your e-Report at any time from Settings.</p>

      <h2>Changes</h2>
      <p>If we change these terms in a way that matters, we will tell you in the app before the change applies.</p>
    </article>
  );
}
