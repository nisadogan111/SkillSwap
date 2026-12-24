import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InteractiveCard } from "@/components/y2k/interactive-card";

const steps = [
  {
    title: "Becerini yaz",
    description: "İyi bildiğin bir konuyu kısa ve net şekilde eklersin.",
  },
  {
    title: "Karşılığını seç",
    description: "Öğrenmek istediğin beceriyi filtreleyip eşleşme istersin.",
  },
  {
    title: "Takas et",
    description: "Kabul edilen eşleşmede güvenli bir şekilde iletişim kurarsın.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="nasil-calisir" className="space-y-5">
      <div className="space-y-1">
        <p className="text-sm font-medium uppercase tracking-wide text-primary">
          3 adımda başla
        </p>
        <h2 id="nasil-calisir" className="font-display text-2xl font-semibold tracking-tight">
          Nasıl Çalışır?
        </h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {steps.map((step, index) => (
          <InteractiveCard key={step.title}>
            <Card>
              <CardHeader>
                <p className="text-sm font-medium text-primary">0{index + 1}</p>
                <CardTitle>{step.title}</CardTitle>
                <CardDescription>{step.description}</CardDescription>
              </CardHeader>
            </Card>
          </InteractiveCard>
        ))}
      </div>
    </section>
  );
}
