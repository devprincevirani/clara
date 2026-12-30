import { z } from "zod";
import { listModels } from "@/features/ai/list-models";
import { connect } from "@/features/ai/server";
import { getStaff } from "@/features/staff/session";
import { can } from "@/lib/permissions";

/** The models that the saved key can use, for the "Add a model" form. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const staff = await getStaff();
  if (!staff || !can(staff.role, "ai.manage")) {
    return Response.json({ error: "not-allowed" }, { status: 403 });
  }
  const id = z.uuid().safeParse((await params).id);
  const connection = id.success ? await connect(id.data) : null;
  if (!connection) return Response.json({ error: "not-found" }, { status: 404 });

  return Response.json(await listModels(connection), {
    headers: { "Cache-Control": "no-store" },
  });
}
