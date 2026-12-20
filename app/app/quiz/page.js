import { QuizFunnel } from "@/components/quiz/QuizFunnel";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return pageMetadata("/quiz");
}

export default function QuizRoute() {
  return <QuizFunnel />;
}
