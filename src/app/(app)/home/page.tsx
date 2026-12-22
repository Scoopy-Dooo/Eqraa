import { currentUser } from "@/lib/session";
import { getAdmin } from "@/lib/rbac";
import { HomeDataProvider } from "@/components/HomeDataProvider";
import { LogoutButton } from "@/components/LogoutButton";

export default async function Home() {
  await currentUser(); // redirect handled by layout; just ensure session is valid
  const isAdmin = !!(await getAdmin());
  return (
    <>
      <HomeDataProvider isAdmin={isAdmin} />
      <LogoutButton />
    </>
  );
}
