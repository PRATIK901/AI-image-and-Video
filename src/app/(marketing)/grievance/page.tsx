// Template — have a lawyer review before launch.
// /grievance — text lives in config/legal/grievance.ts, officer details in config/company.ts.

import { MailIcon, MapPinIcon, PhoneIcon, ClockIcon } from "lucide-react";
import { company } from "@config/company";
import { grievanceDoc, grievanceTimelines } from "@config/legal/grievance";
import { LegalPage } from "@/components/legal/legal-page";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: grievanceDoc.title,
  description: grievanceDoc.description,
  path: "/grievance",
});

const officer = company.grievanceOfficer;

export default function GrievancePage() {
  return (
    <LegalPage doc={grievanceDoc}>
      {/* Contact card — the details the IT Rules and DPDP Rules require us to publish */}
      <section aria-labelledby="officer-title" className="mb-10 rounded-2xl glass p-5 sm:p-6">
        <h2 id="officer-title" className="text-base font-semibold">
          Contact the Grievance Officer
        </h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Name</dt>
            <dd className="mt-1 font-medium">
              {officer.name}, {officer.designation}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <MailIcon aria-hidden="true" className="size-3.5" /> Email
            </dt>
            <dd className="mt-1">
              <a
                href={`mailto:${officer.email}`}
                className="font-medium underline decoration-brand-violet/60 underline-offset-4 hover:decoration-brand-violet"
              >
                {officer.email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <PhoneIcon aria-hidden="true" className="size-3.5" /> Phone
            </dt>
            <dd className="mt-1 font-medium">{officer.phone}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <ClockIcon aria-hidden="true" className="size-3.5" /> Hours
            </dt>
            <dd className="mt-1 font-medium">{officer.hours}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <MapPinIcon aria-hidden="true" className="size-3.5" /> Postal address
            </dt>
            <dd className="mt-1 font-medium">
              {company.legalName}, {company.registeredAddress}
            </dd>
          </div>
        </dl>
        <p className="mt-5 text-sm text-muted-foreground">
          We acknowledge complaints within {grievanceTimelines.acknowledgeHours} hours and aim to
          resolve them within {grievanceTimelines.resolveDays} days.
        </p>
      </section>
    </LegalPage>
  );
}
