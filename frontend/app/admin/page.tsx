import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { sectionFrom, sections } from "@/lib/admin-validation";
import { BackendApiError, backendFetch, currentUser, getAdminOverview } from "@/lib/backend";
import { rupees } from "@/lib/storefront";
import ProductEditor from "./ProductEditor";

type AdminRecord = Record<string, unknown> & {
  id: string;
  name?: string;
  product?: { name: string };
  active?: boolean;
  approved?: boolean;
  status?: string;
};

async function save(data: FormData) {
  "use server";
  const section = sectionFrom(String(data.get("section")));
  let message: string;
  try {
    const input = JSON.parse(String(data.get("input")));
    const result = await backendFetch<{ message: string }>(`/api/admin/${encodeURIComponent(section)}`, {
      method: data.get("remove") === "yes" ? "DELETE" : "POST",
      body: JSON.stringify(input),
    });
    message = result.message;
  } catch (error) {
    message =
      error instanceof BackendApiError
        ? error.message
        : "Could not save this change. Check the fields and try again.";
  }
  revalidatePath("/admin");
  redirect("/admin?section=" + section + "&message=" + encodeURIComponent(message));
}

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; page?: string; message?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?next=/admin");
  if (user.role !== "ADMIN") notFound();

  const query = await searchParams;
  const section = sectionFrom(query.section);
  const page = Math.max(1, Math.min(100000, Math.trunc(Number(query.page) || 1)));
  const overview = await getAdminOverview(section, page);
  const { metrics, categories, pageSize } = overview;
  const records = overview.records as AdminRecord[];

  return (
    <section className="page-shell">
      <h1>Store administration</h1>
      <p>
        Revenue {rupees(metrics.revenue)} · {metrics.orders} orders · {metrics.customers} customers ·{" "}
        {metrics.products} products · {metrics.lowStock} low stock
      </p>
      <nav aria-label="Admin sections" className="admin-nav">
        {sections.map((key) => (
          <Link key={key} href={"/admin?section=" + key} aria-current={section === key ? "page" : undefined}>
            {key}
          </Link>
        ))}
      </nav>
      {query.message && <p role="status">{query.message}</p>}
      <h2>{section[0].toUpperCase() + section.slice(1)}</h2>
      {(section === "products" || section === "categories") && (
        <details>
          <summary>Add {section === "products" ? "product" : "category"}</summary>
          <ProductEditor section={section} categories={categories} save={save} />
        </details>
      )}
      {!records.length && <p>No records in this section.</p>}
      {records.slice(0, pageSize).map((record) => (
        <details className="admin-record" key={record.id}>
          <summary>
            {"name" in record && typeof record.name === "string"
              ? record.name
              : "product" in record && record.product
                ? record.product.name
                : record.id}
          </summary>
          {section === "products" || section === "categories" ? (
            <ProductEditor section={section} categories={categories} record={record} save={save} />
          ) : (
            <>
              <dl>
                {Object.entries(record)
                  .filter(([key, value]) => key !== "userId" && (typeof value === "string" || typeof value === "number"))
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{String(value)}</dd>
                    </div>
                  ))}
              </dl>
              {"active" in record && typeof record.active === "boolean" && (
                <Action section={section} input={{ id: record.id, active: !record.active }}>
                  {record.active ? "Suspend customer" : "Restore customer"}
                </Action>
              )}
              {"approved" in record && typeof record.approved === "boolean" && (
                <Action section={section} input={{ id: record.id, approved: !record.approved }}>
                  {record.approved ? "Hide review" : "Publish review"}
                </Action>
              )}
              {"status" in record && typeof record.status === "string" && record.status !== "DELIVERED" && (
                <Action
                  section={section}
                  input={{
                    id: record.id,
                    status: ({ CONFIRMED: "PROCESSING", PROCESSING: "SHIPPED", SHIPPED: "DELIVERED" } as Record<string, string>)[
                      record.status
                    ],
                  }}
                >
                  Advance order status
                </Action>
              )}
            </>
          )}
        </details>
      ))}
      <nav className="admin-nav" aria-label="Pagination">
        {page > 1 && <Link href={`/admin?section=${section}&page=${page - 1}`}>Previous</Link>}
        {overview.hasNext && <Link href={`/admin?section=${section}&page=${page + 1}`}>Next</Link>}
      </nav>
    </section>
  );
}

function Action({ section, input, children }: { section: string; input: object; children: string }) {
  return (
    <form action={save}>
      <input type="hidden" name="section" value={section} />
      <input type="hidden" name="input" value={JSON.stringify(input)} />
      <button className="button">{children}</button>
    </form>
  );
}
