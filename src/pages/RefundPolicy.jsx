import { Link } from "react-router-dom";
import LegalDocumentLayout from "../components/LegalDocumentLayout.jsx";
import { usePublicSettings } from "../hooks/usePublicSettings.js";
import { useSiteTitle } from "../hooks/useSiteTitle.js";

const TOC = [
  { href: "#overview", label: "Overview" },
  { href: "#eligibility", label: "When refunds apply" },
  { href: "#request", label: "How to request" },
  { href: "#timing", label: "Timing & method" },
  { href: "#exceptions", label: "Non-refundable amounts" },
  { href: "#contact", label: "Contact" },
];

const LAST_UPDATED = "December 6, 2026";

function ContactChannels({ pub }) {
  return (
    <>
      <a href={`mailto:${pub.contactEmail}`}>{pub.contactEmail}</a>
      {pub.contactPhone ? (
        <>
          {" "}
          or <a href={`tel:${pub.contactPhone.replace(/\s/g, "")}`}>{pub.contactPhone}</a>
        </>
      ) : null}
    </>
  );
}

export default function RefundPolicy() {
  const pub = usePublicSettings();
  useSiteTitle("Refund Policy");

  const depositLine = pub.requireDeposit === false
    ? "Website bookings are paid in full when the reservation is confirmed."
    : `Website bookings require a ${pub.depositPercent}% deposit when the reservation is confirmed, with any balance due as set out in our Terms & Conditions.`;

  return (
    <LegalDocumentLayout
      eyebrow="Your booking"
      title="Refunds,"
      titleEmphasis="clearly explained."
      lead={`How approved refunds are calculated and returned for stays at ${pub.propertyName}, including after cancellation or when we cannot honour a confirmed booking.`}
      breadcrumbLabel="Refund Policy"
      toc={TOC}
    >
      <p>
        This Refund Policy works together with our{" "}
        <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>. It is an editable template, not legal advice.
        Confirm your actual rules and have the final text reviewed before publishing.
      </p>
      <span className="legal-date">Last updated: {LAST_UPDATED}</span>

      <h2 id="overview">Overview</h2>
      <p>
        {depositLine} Payments made through our website are processed by our payment provider (PayHere).{" "}
        {pub.propertyName} does not store full card numbers on this site.
      </p>
      <p>
        A refund is money returned to you after we approve it — for example when you cancel within the allowed window,
        when we cancel your stay, or when a duplicate or erroneous charge is corrected. This policy does not replace
        your statutory rights where applicable law provides otherwise.
      </p>

      <h2 id="eligibility">When refunds apply</h2>
      <p>
        Whether you receive a full refund, a partial refund, or no refund depends on when you cancel, whether you
        checked in, and the cancellation rules that applied at the time of booking. Our cancellation policy is:
      </p>
      <p>{pub.cancellationPolicy}</p>
      <p>
        If we must cancel your confirmed stay for reasons within our control, we will refund amounts you have already
        paid for the affected nights, unless we agree a different remedy with you (such as moving dates). Bookings made
        through third-party platforms follow that platform&apos;s refund rules, not this page.
      </p>

      <h2 id="request">How to request a refund</h2>
      <p>
        To cancel a stay or ask about a refund, contact us as soon as possible at <ContactChannels pub={pub} />. Include
        your name, reservation reference (if you have one), stay dates, and a brief reason so we can respond quickly.
      </p>
      <p>
        We will confirm whether a refund is due under the cancellation policy and tell you the amount before processing.
        Refunds are not automatic until we have reviewed and approved the request.
      </p>

      <h2 id="timing">Timing &amp; payment method</h2>
      <p>
        Approved refunds for card payments made through PayHere are sent back to the original payment method where
        possible. Partial refunds may apply when only part of your stay is refundable or when a payment-processing
        charge is retained as permitted in our terms.
      </p>
      <p>
        After we initiate a refund, your bank or card issuer usually posts the amount within several business days, but
        timing is outside our control. If you do not see the refund after a reasonable period, contact us with your
        booking details and we will help trace it with the payment provider.
      </p>

      <h2 id="exceptions">Non-refundable amounts</h2>
      <p>
        The following are examples of amounts that may not be refunded, depending on your booking and our terms:
        charges for nights or fees that fall outside the cancellation window; no-shows without prior notice; damage,
        missing items, or extra cleaning charged after departure; and non-refundable offers or third-party fees we do not
        control.
      </p>
      <p>
        Any approved refund is calculated in Sri Lankan Rupees (LKR) based on what you paid for the refundable portion
        of your stay, not on exchange-rate movements after payment.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions about refunds or cancellations should be sent to <ContactChannels pub={pub} />. For privacy matters,
        see our <Link to="/privacy-policy">Privacy Policy</Link>.
      </p>

    </LegalDocumentLayout>
  );
}