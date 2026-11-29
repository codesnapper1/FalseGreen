import { approveChange } from "@/lib/approveChangeRoute";

export async function POST(request: Request) {
  return approveChange(request, false);
}
