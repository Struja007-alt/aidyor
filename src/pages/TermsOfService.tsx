import { useEffect } from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { Link } from "react-router-dom";

const TermsOfService = () => {
  useEffect(() => {
    document.title = "Terms of Service | AIDYOR";
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-primary hover:text-primary/80 transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to App
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <FileText className="w-8 h-8 text-primary" />
          <h1 className="text-3xl md:text-4xl font-bold">Terms of Service</h1>
        </div>

        <p className="text-muted-foreground mb-8">Last updated: December 14, 2026</p>

        <div className="prose prose-invert max-w-none space-y-6">
          <p>
            By accessing or using AIDYOR, including the AIDYOR API ("the API"), you agree to
            these Terms of Service ("Terms"). If you do not agree, please do not use AIDYOR.
          </p>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">1. Acceptance of Terms</h2>
            <p className="mt-2">
              By using AIDYOR, you confirm that you have read, understood, and agreed to these Terms. These Terms apply to all users, including individuals and businesses. You must be at least 18 years old to use paid services.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">2. Description of Service</h2>
            <p className="mt-2">
              AIDYOR provides cryptocurrency analysis and risk assessment tools through a web app, browser extension, Telegram bot, and API (together, "the Service"). The Service is provided "as is" and "as available." We may modify, suspend, or discontinue any part of it. If we discontinue a paid feature, we will refund the unused part of any prepaid fee.
            </p>
            <p className="mt-2 font-medium">
              AIDYOR's risk scores, flags, and analysis are informational tools only. They are not financial, investment, trading, or legal advice, and are not a guarantee that any token is safe or unsafe. You are solely responsible for your own research and decisions, and for any decisions made by your own users or customers if you use the API to build a product for others.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">3. User Responsibilities</h2>
            <p>
              You agree to:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Use the Service only for lawful purposes</li>
              <li>Not misuse, modify, reverse engineer, or attempt to disrupt the Service</li>
              <li>Not use the Service for harmful, abusive, illegal, or unauthorized activities</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">4. Intellectual Property</h2>
            <p>
              All content, features, logos, and functionality of AIDYOR belong to AIDYOR's operator or its licensors and are protected by applicable intellectual property laws.
            </p>
            <p className="mt-2">
              You may not copy, distribute, or exploit any part of the Service without prior written permission, except as allowed by law.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">5. User-Generated Content</h2>
            <p>
              If you input, upload, or generate content through the Service:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>You retain ownership of your content</li>
              <li>You grant AIDYOR a limited license to use the content solely to provide the Service</li>
              <li>You are responsible for ensuring your content does not violate laws or third-party rights</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">6. Disclaimer of Warranties</h2>
            <p>
              To the extent permitted by law, the Service is provided "as is" and "as available" without warranties of any kind, either express or implied.
            </p>
            <p className="mt-2">
              We do not guarantee that:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>The Service will always function without errors</li>
              <li>The Service will meet your expectations</li>
              <li>Any information provided is fully accurate, complete, or reliable</li>
              <li>The Service will detect every risk, scam, or malicious token</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">7. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, AIDYOR and its developers shall not be liable for any direct, indirect, incidental, or consequential damages arising from:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>Use or inability to use the Service</li>
              <li>Data loss</li>
              <li>Service interruptions or errors</li>
              <li>Decisions made based on risk scores, flags, or analysis provided by AIDYOR</li>
            </ul>
            <p className="mt-2">
              Where liability cannot be fully excluded, AIDYOR's total liability for any claim relating to the Service is limited to the total fees you paid in the twelve (12) months before the claim, or $100 USD, whichever is greater.
            </p>
            <p className="mt-2">
              Nothing in these Terms limits liability that cannot be limited by law, or any mandatory rights you have as a consumer.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">8. API and Business (B2B) Services</h2>
            <p>
              This section applies if you access AIDYOR through the API using an API key.
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1">
              <li>You are responsible for keeping your API key confidential and secure. You are liable for all activity under your API key, whether authorized by you or not.</li>
              <li>API access is subject to the rate limits and monthly call limits of your plan. We may throttle, queue, or reject requests that exceed them, and may change limits with notice posted on our pricing page.</li>
              <li>Usage beyond your plan&apos;s monthly limit ("overage") is billed automatically at the overage rate listed for your plan at the time of use, and will appear on your next invoice.</li>
              <li>We do not guarantee any specific uptime or service level for the API. It may be unavailable due to maintenance, third-party outages, or circumstances beyond our control.</li>
              <li>If you use the API to provide a product or service to your own end users, you are solely responsible for how you present AIDYOR's data to them, and you agree to indemnify and hold AIDYOR harmless from any claim arising from that use or presentation.</li>
              <li>We may suspend or terminate API access immediately for actual or suspected abuse, non-payment, or violation of these Terms.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">9. Payments, Cancellation and Refunds</h2>
            <p>
              <strong>Subscriptions.</strong> Subscriptions renew automatically each billing period until cancelled. You may cancel at any time by emailing api@aidyor.app. Cancellation takes effect at the end of the current billing period. We do not refund partial periods, except as set out below or where required by law.
            </p>
            <p className="mt-2">
              <strong>Pay-per-scan (x402).</strong> Each scan is paid individually in cryptocurrency. You are charged only if the scan succeeds. A delivered scan is non-refundable, except where required by law. In the rare case that payment is taken but no result reaches you, we will refund it to the paying wallet.
            </p>
            <p className="mt-2">
              <strong>Billing errors.</strong> If you were charged twice or incorrectly, we will refund the incorrect amount.
            </p>
            <p className="mt-2">
              <strong>EU consumer right of withdrawal.</strong> If you are a consumer in the EU, you may withdraw from a purchase within 14 days of concluding the contract, without giving a reason, by sending a clear statement to api@aidyor.app. If you expressly asked us to start a service during that period, you will pay a proportionate amount for what was provided before you withdrew. You lose the right of withdrawal once a service has been fully performed, or once supply of digital content has begun, only where you gave the prior consent and acknowledgement required by law.
            </p>
            <p className="mt-2">
              <strong>How refunds are paid.</strong> Approved refunds are issued within 14 days using the original payment method. Cryptocurrency payments are refunded in the same asset and amount to the paying wallet.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">10. Termination</h2>
            <p>
              We may suspend or terminate access to the Service if you violate these Terms or misuse it.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">11. Changes to These Terms</h2>
            <p>
              We may update these Terms from time to time. For material changes affecting paid users, we will give at least 14 days' notice before they take effect, and you may cancel before then. Other changes take effect when posted. Changes do not apply retroactively to purchases already made.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">12. Governing Law</h2>
            <p>
              These Terms are governed by the laws of the Republic of Croatia. If you are a consumer, you also keep the protection of the mandatory laws of your country of residence and may bring proceedings in its courts where the law allows.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mt-8 mb-4">13. Contact Us</h2>
            <p>
              Questions, cancellations, and refund requests: api@aidyor.app.
            </p>
          </section>
        </div>

        {/* Footer Links */}
        <div className="mt-12 pt-8 border-t border-border text-center text-sm text-muted-foreground">
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/privacy-policy" className="text-primary hover:text-primary/80 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/cookie-policy" className="text-primary hover:text-primary/80 transition-colors">
              Cookie Policy
            </Link>
            <Link to="/disclaimer" className="text-primary hover:text-primary/80 transition-colors">
              Disclaimer
            </Link>
          </div>
          <p className="mt-4">© {new Date().getFullYear()} AIDYOR. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
