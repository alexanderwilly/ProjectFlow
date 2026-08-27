import { redirect } from "next/navigation";

export default function ProjectRootRedirectPage() {
  redirect("/user/dashboard");
}
