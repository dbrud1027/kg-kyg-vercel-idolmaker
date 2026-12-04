import { connection } from "next/server";
import { errorResponse, requireAdmin } from "@/lib/serverAuth";
import { getAdminEmails, listUsers } from "@/lib/store";

/** 회원 목록 */
export async function GET(req: Request) {
  await connection();
  try {
    await requireAdmin(req);
    const [users, admins] = await Promise.all([listUsers(), getAdminEmails()]);
    return Response.json({ users: users.map((u) => ({ ...u, isAdmin: admins.includes(u.email) })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}
