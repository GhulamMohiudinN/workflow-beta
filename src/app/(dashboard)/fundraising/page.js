import { redirect } from "next/navigation";

// "Fundraising" was renamed "Budget management"; old links still land there.
export default function FundraisingMoved() {
  redirect("/budget-management");
}
