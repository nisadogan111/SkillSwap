import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const steps = [
  {
    title: "Becerini yaz",
    description: "İyi bildiğin bir konuyu kısa ve net şekilde ekleyeceksin.",
  },
  {
    title: "Karşılığını seç",
    description: "Öğrenmek istediğin beceriyi filtreleyip eşleşme isteyeceksin.",
  },
  {
    title: "Takas et",
    description: "Kabul edilen eşleşmede güvenli bir şekilde iletişim kuracaksın.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="nasil-calisir" className="grid gap-4 sm:grid-cols-3">
      {steps.map((step, index) => (
        <Card key={step.title}>
          <CardHeader>
            <p className="text-sm font-medium text-primary">0{index + 1}</p>
            <CardTitle id={index === 0 ? "nasil-calisir" : undefined}>
              {step.title}
            </CardTitle>
            <CardDescription>{step.description}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </section>
  );
}
