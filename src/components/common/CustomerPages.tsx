import { ManagedFormDialog } from "./ManagedFormDialog";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CalendarDays, CarFront, Receipt, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KpiCard } from "./KpiCard";
import { PageHeader } from "./PageHeader";
import { EmptyState } from "./EmptyState";
import { DataTable, type Column } from "./DataTable";
import { CustomerStatus as StatusBadge } from "./CustomerStatus";
import { CurrencyText } from "./CurrencyText";
import { DateTimeText } from "./DateTimeText";
import { ConfirmDialog } from "./ConfirmDialog";
import { FilterSelect } from "./CatalogPages";
import {
  profileOptions,
  overviewOptions,
  reservationsOptions,
  reservationOptions,
  rentalsOptions,
  invoicesOptions,
  invoiceOptions,
} from "@/services/customer-query";
import { cancelCustomerReservation } from "@/services/customer.functions";
import type { CustomerSearch } from "@/lib/customer-schemas";
export function CustomerOverview() {
  const { data } = useSuspenseQuery(overviewOptions);
  return (
    <>
      <PageHeader
        title="Your next journey starts here"
        description="Welcome to your FleetRent account."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Upcoming reservations" value={data.upcoming} icon={CalendarDays} />
        <KpiCard label="Active rentals" value={data.active} icon={CarFront} />
        <KpiCard
          label="Outstanding balance"
          value={data.outstanding === null ? "—" : <CurrencyText value={data.outstanding} />}
          icon={Receipt}
        />
        <KpiCard label="Completed rentals" value={data.completed} icon={CheckCircle2} />
      </div>
      <section className="mt-12 border-y py-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <h2 className="text-2xl font-semibold text-navy">Where to next?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Find a vehicle for your next trip.</p>
          </div>
          <Button asChild>
            <Link to="/vehicles">
              Explore vehicles <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <Link to="/portal/bookings" className="flex items-center justify-between border-b py-5">
          <span>
            <span className="block font-semibold">My reservations</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Dates, approval status and rental details
            </span>
          </span>
          <ArrowRight className="size-5" />
        </Link>
        <Link to="/portal/payments" className="flex items-center justify-between border-b py-5">
          <span>
            <span className="block font-semibold">Invoices & payments</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Your charges and recorded payments
            </span>
          </span>
          <ArrowRight className="size-5" />
        </Link>
      </div>
    </>
  );
}
type Props = { search: CustomerSearch; onChange: (p: Partial<CustomerSearch>) => void };
type Row = {
  id: string;
  reference: string;
  vehicle: string | null;
  date: string | null;
  end: string | null;
  status: string;
  amount: number | null;
  balance: number | null;
};
function CustomerList({
  search,
  onChange,
  rows,
  total,
  kind,
}: {
  search: CustomerSearch;
  onChange: Props["onChange"];
  rows: Row[];
  total: number;
  kind: "reservations" | "rentals" | "invoices";
}) {
  const title =
    kind === "reservations"
      ? "My reservations"
      : kind === "rentals"
        ? "Rental history"
        : "Invoices & payments";
  const statuses =
    kind === "reservations"
      ? ["pending", "approved", "rejected", "cancelled", "expired", "completed"]
      : kind === "rentals"
        ? ["active", "overdue", "completed"]
        : ["draft", "issued", "partially_paid", "paid", "void"];
  const columns: Column<Row>[] = [
    {
      key: "reference",
      header: "Reference",
      cell: (r) =>
        kind === "reservations" ? (
          <Link
            to="/portal/bookings/$reservationId"
            params={{ reservationId: r.id }}
            className="font-medium text-primary"
          >
            {r.reference}
          </Link>
        ) : kind === "invoices" ? (
          <Link
            to="/portal/payments/$invoiceId"
            params={{ invoiceId: r.id }}
            className="font-medium text-primary"
          >
            {r.reference}
          </Link>
        ) : (
          r.reference
        ),
    },
    ...(kind !== "invoices"
      ? [
          {
            key: "vehicle",
            header: "Vehicle",
            cell: (r: Row) => r.vehicle ?? "Vehicle unavailable",
          },
        ]
      : []),
    {
      key: "date",
      header:
        kind === "reservations" ? "Pickup" : kind === "rentals" ? "Expected return" : "Issued",
      cell: (r) => <DateTimeText value={r.date} />,
    },
    ...(kind === "reservations"
      ? [{ key: "end", header: "Return", cell: (r: Row) => <DateTimeText value={r.end} /> }]
      : []),
    ...(kind !== "rentals"
      ? [{ key: "amount", header: "Total", cell: (r: Row) => <CurrencyText value={r.amount} /> }]
      : []),
    ...(kind === "invoices"
      ? [
          {
            key: "balance",
            header: "Balance",
            cell: (r: Row) => <CurrencyText value={r.balance} />,
          },
        ]
      : []),
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <>
      <PageHeader
        title={title}
        description={
          kind === "invoices"
            ? "Invoices and payments recorded by the rental desk."
            : "Your FleetRent journeys."
        }
        actions={
          <Button asChild>
            <Link to="/vehicles">
              Browse vehicles <ArrowRight />
            </Link>
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-[1fr_200px_200px]">
        <div>
          <label htmlFor="customer-search" className="mb-2 block text-xs text-muted-foreground">
            Search reference
          </label>
          <Input
            id="customer-search"
            value={search.search}
            onChange={(e) => onChange({ search: e.target.value, page: 1 })}
            placeholder="Reference number"
          />
        </div>
        <FilterSelect
          label="Status"
          value={search.status}
          options={statuses.map((v) => ({ value: v, label: v.replaceAll("_", " ") }))}
          onChange={(v) => onChange({ status: v, page: 1 })}
        />
        <FilterSelect
          label="Sort"
          value={search.sort}
          options={[
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
          ]}
          onChange={(v) => onChange({ sort: v === "oldest" ? "oldest" : "newest", page: 1 })}
        />
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        total={total}
        page={search.page}
        pageSize={20}
        onPageChange={(page) => onChange({ page })}
        emptyTitle={`No ${kind} found`}
        emptyDescription="Your records will appear here when available."
      />
    </>
  );
}
export function CustomerReservations({ search, onChange }: Props) {
  const { data } = useSuspenseQuery(reservationsOptions(search));
  return (
    <CustomerList
      kind="reservations"
      search={search}
      onChange={onChange}
      total={data.total}
      rows={data.rows.map((r) => ({
        id: r.id,
        reference: r.reservation_code,
        vehicle: r.vehicles ? `${r.vehicles.brand} ${r.vehicles.model}` : null,
        date: r.pickup_at,
        end: r.return_at,
        status: r.status,
        amount: r.estimated_total,
        balance: null,
      }))}
    />
  );
}
export function CustomerRentals({ search, onChange }: Props) {
  const { data } = useSuspenseQuery(rentalsOptions(search));
  return (
    <CustomerList
      kind="rentals"
      search={search}
      onChange={onChange}
      total={data.total}
      rows={data.rows.map((r) => ({
        id: r.id,
        reference: r.rental_code,
        vehicle: r.vehicles ? `${r.vehicles.brand} ${r.vehicles.model}` : null,
        date: r.expected_return_at,
        end: r.actual_return_at,
        status: r.status,
        amount: null,
        balance: null,
      }))}
    />
  );
}
export function CustomerInvoices({ search, onChange }: Props) {
  const { data } = useSuspenseQuery(invoicesOptions(search));
  return (
    <CustomerList
      kind="invoices"
      search={search}
      onChange={onChange}
      total={data.total}
      rows={data.rows.map((r) => ({
        id: r.id,
        reference: r.invoice_number,
        vehicle: null,
        date: r.issued_at,
        end: null,
        status: r.status,
        amount: r.total_amount,
        balance: r.balance_due,
      }))}
    />
  );
}
export function CustomerReservation({ id }: { id: string }) {
  const { data: r } = useSuspenseQuery(reservationOptions(id));
  const [reason, setReason] = useState("");
  const cancel = useServerFn(cancelCustomerReservation);
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => cancel({ data: { id, reason } }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["customer-reservation", id] });
      await qc.invalidateQueries({ queryKey: ["customer-reservations"] });
      await qc.invalidateQueries({ queryKey: ["customer-overview"] });
      toast.success("Reservation cancelled.");
    },
    onError: (e) => toast.error(e.message),
  });
  if (!r)
    return (
      <EmptyState
        title="Reservation not found"
        description="This reservation is unavailable or does not belong to your account."
      />
    );
  return (
    <>
      <Button asChild variant="link" className="mb-4 px-0">
        <Link to="/portal/bookings">← My reservations</Link>
      </Button>
      <PageHeader
        title={r.reservation_code}
        description={r.vehicles ? `${r.vehicles.brand} ${r.vehicles.model}` : "Vehicle unavailable"}
        actions={<StatusBadge status={r.status} />}
      />
      <dl className="grid gap-7 border-y py-8 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Pickup", <DateTimeText value={r.pickup_at} />],
          ["Return", <DateTimeText value={r.return_at} />],
          ["Rental days", r.rental_days],
          ["Estimated rental total", <CurrencyText value={r.estimated_total} />],
          ["Daily rate", <CurrencyText value={r.daily_rate_snapshot} />],
        ].map(([label, value], i) => (
          <div key={i}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-2 font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {r.notes && <p className="mt-6 text-sm">Notes: {r.notes}</p>}
      {r.decision_reason && <p className="mt-4 text-sm">Rental desk note: {r.decision_reason}</p>}
      <Button asChild variant="outline" className="mt-6">
        <Link to="/vehicles/$vehicleId" params={{ vehicleId: r.vehicle_id }}>
          View vehicle <ArrowRight />
        </Link>
      </Button>
      {["pending", "approved"].includes(r.status) && new Date(r.pickup_at) > new Date() && (
        <section className="mt-10 max-w-lg border-t pt-6">
          <h2 className="font-semibold">Cancel reservation</h2>
          <label htmlFor="cancel-reason" className="mb-2 mt-4 block text-sm">
            Reason for cancellation
          </label>
          <Input
            id="cancel-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={2000}
          />
          <ConfirmDialog
            title="Cancel this reservation?"
            description="Your cancellation will be recorded. This cannot be undone."
            confirmLabel="Cancel reservation"
            trigger={
              <Button
                variant="destructive"
                className="mt-4"
                disabled={!reason.trim() || mutation.isPending}
              >
                Cancel reservation
              </Button>
            }
            onConfirm={async () => {
              await mutation.mutateAsync();
            }}
          />
          {mutation.error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {mutation.error.message}
            </p>
          )}
        </section>
      )}
    </>
  );
}
export function CustomerProfile() {
  const [edit,setEdit] = useState<"profile"|"customer"|null>(null);
  const { data } = useSuspenseQuery(profileOptions);
  const c = data.customer;
  return (
    <>
      <PageHeader
        title="Customer profile"
        description="Your personal details and verification status."
        actions={<><Button variant="outline" onClick={()=>setEdit("profile")}>Edit personal profile</Button>{c?.verification_status!=="verified"&&<Button onClick={()=>setEdit("customer")}>{c?"Edit customer details":"Complete customer details"}</Button>}</>}
      />
      <section className="border-y py-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold">{data.profile.full_name}</h2>
          <StatusBadge status={c?.verification_status ?? data.profile.status} />
        </div>
        <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Email", data.profile.email],
            ["Phone", data.profile.phone],
            ["Customer reference", c?.customer_code],
            ["Contact email", c?.contact_email],
            ["Contact phone", c?.contact_phone],
            ["Address", c?.address],
            ["License expiry", c?.license_expiry],
            ["Account status", c?.account_status],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-2 break-words font-medium">{value ?? "Not provided"}</dd>
            </div>
          ))}
        </dl>
      </section>
      {!c && (
        <EmptyState
          title="Customer details have not been added"
          description="Complete your customer details, then ask the rental desk to verify your identity before reserving."
        />
      )}
      <p className="mt-6 text-sm text-muted-foreground">
        Verified identity records remain locked; contact the rental desk for identity changes.
      </p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/contact">
          Contact FleetRent <ArrowRight />
        </Link>
      </Button>
      {edit&&<ManagedFormDialog action={edit} initial={edit==="profile"?{full_name:data.profile.full_name,phone:data.profile.phone??""}:c?{first_name:c.first_name,last_name:c.last_name,birth_date:c.birth_date,address:c.address,contact_phone:c.contact_phone,contact_email:c.contact_email??"",id_type:c.id_type,id_number:c.id_number,license_number:c.license_number,license_expiry:c.license_expiry,license_image_path:c.license_image_path??""}:{}} onClose={()=>setEdit(null)}/>}
    </>
  );
}
export function CustomerInvoice({ id, page }: { id: string; page: number }) {
  const { data } = useSuspenseQuery(invoiceOptions(id, page));
  const navigate = useNavigate();
  if (!data)
    return (
      <EmptyState
        title="Invoice not found"
        description="This invoice is unavailable or does not belong to your account."
      />
    );
  const i = data.invoice;
  return (
    <>
      <Button asChild variant="link" className="mb-4 px-0">
        <Link to="/portal/payments">← Invoices & payments</Link>
      </Button>
      <PageHeader
        title={i.invoice_number}
        description="Your invoice and recorded payment history."
        actions={<StatusBadge status={i.status} />}
      />
      <dl className="grid gap-6 border-y py-7 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Rental & service charges", i.subtotal],
          ["Approved discount", i.discount_amount],
          ["Taxable subtotal", i.taxable_subtotal],
          ["Tax", i.tax_amount],
          ["Late fees & penalties", i.penalty_total],
          ["Total amount", i.total_amount],
          ["Recorded payments", i.amount_paid],
          ["Balance due", i.balance_due],
        ].map(([label, amount]) => (
          <div key={String(label)}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-2 text-xl font-semibold">
              <CurrencyText value={Number(amount)} />
            </dd>
          </div>
        ))}
      </dl>
      <h2 className="mb-4 mt-8 text-xl font-semibold">Invoice items</h2>
      <DataTable
        rows={data.items}
        rowKey={(r) => r.id}
        total={data.itemTotal}
        page={page}
        pageSize={20}
        onPageChange={(p) =>
          void navigate({
            to: "/portal/payments/$invoiceId",
            params: { invoiceId: id },
            search: { page: p },
          })
        }
        columns={[
          { key: "description", header: "Description", cell: (r) => r.description },
          { key: "quantity", header: "Quantity", cell: (r) => r.quantity },
          {
            key: "unit_price",
            header: "Unit price",
            cell: (r) => <CurrencyText value={r.unit_price} />,
          },
          { key: "total", header: "Total", cell: (r) => <CurrencyText value={r.line_total} /> },
        ]}
        emptyTitle="No invoice items"
      />
      <h2 className="mb-4 mt-8 text-xl font-semibold">Recorded payments</h2>
      <DataTable
        rows={data.payments}
        rowKey={(r) => r.id}
        total={data.paymentTotal}
        page={page}
        pageSize={20}
        onPageChange={(p) =>
          void navigate({
            to: "/portal/payments/$invoiceId",
            params: { invoiceId: id },
            search: { page: p },
          })
        }
        columns={[
          { key: "reference", header: "Reference", cell: (r) => r.payment_code },
          { key: "date", header: "Paid", cell: (r) => <DateTimeText value={r.paid_at} /> },
          { key: "method", header: "Method", cell: (r) => r.method },
          { key: "amount", header: "Amount", cell: (r) => <CurrencyText value={r.amount} /> },
          { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
        ]}
        emptyTitle="No recorded payments"
      />
    </>
  );
}
