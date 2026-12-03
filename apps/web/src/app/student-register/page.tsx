import { redirect } from "next/navigation";

export default function StudentRegisterPage() {
  redirect("/login?role=student&mode=register");
}
