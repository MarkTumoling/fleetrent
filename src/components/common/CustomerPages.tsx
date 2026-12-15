import { ManagedFormDialog } from "./ManagedFormDialog";
import { useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CalendarDays, CarFront, Receipt, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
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
  agreementOptions,
  rentalsOptions,
  invoicesOptions,
  invoiceOptions,
} from "@/services/customer-query";
import { cancelCustomerReservation, saveCustomerLicensePath } from "@/services/customer.functions";
import type { CustomerSearch } from "@/lib/customer-schemas";
export function CustomerOverview() {
  const { data } = useSuspenseQuery(overviewOptions);
  return (
    <div className="fr-dashboard fr-customer-dashboard">
      <PageHeader
        title="Your next journey starts here"
        description="Welcome to your FleetRent account."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Upcoming reservations" value={data.upcoming} icon={CalendarDays} />
        <KpiCard label="Active rentals" value={data.active} icon={CarFront} />
        <KpiCard
          label="Outstanding balance"
          value={data.outstanding === null ? "Ã¢â‚¬â€" : <CurrencyText value={data.outstanding} />}
          icon={Receipt}
        />
        <KpiCard label="Completed rentals" value={data.completed} icon={CheckCircle2} />
      </div>
      <section className="fr-customer-dashboard-cta mt-12 border-y py-8">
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
      <div className="fr-customer-dashboard-links mt-8 grid gap-6 sm:grid-cols-2">
        <Link to="/portal/bookings" className="fr-customer-dashboard-link flex items-center justify-between border-b py-5">
          <span>
            <span className="block font-semibold">My reservations</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Dates, approval status and rental details
            </span>
          </span>
          <ArrowRight className="size-5" />
        </Link>
        <Link to="/portal/payments" className="fr-customer-dashboard-link flex items-center justify-between border-b py-5">
          <span>
            <span className="block font-semibold">Invoices & payments</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              Your charges and recorded payments
            </span>
          </span>
          <ArrowRight className="size-5" />
        </Link>
      </div>
    </div>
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
    <div className={kind === "rentals" ? "fr-customer-rentals-page" : undefined}>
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
    </div>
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
        <Link to="/portal/bookings"> My reservations</Link>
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
      <CustomerAgreementPanel reservationId={id} />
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
  const [edit, setEdit] = useState<"profile" | "customer" | null>(null);
  const { data } = useSuspenseQuery(profileOptions);
  const c = data.customer;
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [licenseBusy, setLicenseBusy] = useState(false);
  const [licenseError, setLicenseError] = useState("");
  const saveLicensePath = useServerFn(saveCustomerLicensePath);
  const queryClient = useQueryClient();
  async function uploadLicense() {
    if (!licenseFile || !c || c.verification_status === "verified") return;

    setLicenseError("");

    if (!["image/jpeg", "image/png"].includes(licenseFile.type)) {
      setLicenseError("Only JPEG and PNG files are allowed.");
      return;
    }

    if (licenseFile.size > 5 * 1024 * 1024) {
      setLicenseError("File must not exceed 5 MiB.");
      return;
    }

    setLicenseBusy(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please sign in again.");
      }

      const extension = licenseFile.type === "image/jpeg" ? "jpg" : "png";
      const path = `${authData.user.id}/${crypto.randomUUID()}.${extension}`;

      const upload = await supabase.storage
        .from("customer-licenses")
        .upload(path, licenseFile, {
          upsert: false,
          contentType: licenseFile.type,
        });

      if (upload.error) {
        throw new Error("License upload failed. Please try again.");
      }

      console.log("License path diagnostic:", {
        segmentCount: path.split("/").length,
        firstSegmentLength: path.split("/")[0]?.length,
        secondSegmentLength: path.split("/")[1]?.length,
        extension: path.split(".").pop(),
        matchesUuidFormat:
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$/i.test(
            path,
          ),
      });
      await saveLicensePath({ data: { path } });

      await queryClient.invalidateQueries({
        queryKey: ["customer-profile"],
      });

      setLicenseFile(null);
      toast.success("Driver's license uploaded successfully.");
    } catch (error) {
      setLicenseError(
        error instanceof Error ? error.message : "License upload failed.",
      );
    } finally {
      setLicenseBusy(false);
    }
  }
  return (
    <>
      <PageHeader
        title="Customer profile"
        description="Your personal details and verification status."
        actions={
          <>
            <Button variant="outline" onClick={() => setEdit("profile")}>
              Edit personal profile
            </Button>
            {c?.verification_status !== "verified" && (
              <Button onClick={() => setEdit("customer")}>
                {c ? "Edit customer details" : "Complete customer details"}
              </Button>
            )}
          </>
        }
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
              <dd className="mt-2 wrap-break-words font-medium">
                {value ?? "Not provided"}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      {c && c.verification_status !== "verified" && (
        <section className="mt-7 space-y-4 rounded-lg border p-5">
          <div>
            <h2 className="font-semibold">Driver's License Document</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload a clear image of your driver's license for identity verification. JPEG or PNG
              only, maximum 5 MiB.
            </p>
          </div>
          <p className="text-sm">
            Document status:{" "}
            <span className="font-medium">
              {c.license_image_path ? "Document uploaded" : "No document uploaded"}
            </span>
          </p>
          <Input
            type="file"
            accept="image/jpeg,image/png"
            onChange={(event) => setLicenseFile(event.target.files?.[0] ?? null)}
          />
          {licenseError && (
            <p role="alert" className="text-sm text-destructive">
              {licenseError}
            </p>
          )}
          <Button
            type="button"
            disabled={!licenseFile || licenseBusy}
            onClick={() => void uploadLicense()}
          >
            {licenseBusy ? "Uploading..." : "Upload driver's license"}
          </Button>
        </section>
      )}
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
      {edit && (
        <ManagedFormDialog
          action={edit}
          initial={
            edit === "profile"
              ? { full_name: data.profile.full_name, phone: data.profile.phone ?? "" }
              : c
                ? {
                    first_name: c.first_name,
                    last_name: c.last_name,
                    birth_date: c.birth_date,
                    address: c.address,
                    contact_phone: c.contact_phone,
                    contact_email: c.contact_email ?? "",
                    id_type: c.id_type,
                    id_number: c.id_number,
                    license_number: c.license_number,
                    license_expiry: c.license_expiry,
                    license_image_path: c.license_image_path ?? "",
                  }
                : {}
          }
          onClose={() => setEdit(null)}
        />
      )}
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
        <Link to="/portal/payments"> Invoices & payments</Link>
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

function CustomerAgreementPanel({ reservationId }: { reservationId: string }) {
  const query = useQuery(agreementOptions(reservationId));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasInk, setHasInk] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  function clearSignature() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    context?.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  }

  function startDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    canvas.setPointerCapture(event.pointerId);
    const rect = canvas.getBoundingClientRect();
    context.beginPath();
    context.moveTo(
      ((event.clientX - rect.left) / rect.width) * canvas.width,
      ((event.clientY - rect.top) / rect.height) * canvas.height,
    );
  }

  function draw(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !canvas.hasPointerCapture(event.pointerId)) return;
    const rect = canvas.getBoundingClientRect();
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#172033";
    context.lineTo(
      ((event.clientX - rect.left) / rect.width) * canvas.width,
      ((event.clientY - rect.top) / rect.height) * canvas.height,
    );
    context.stroke();
    setHasInk(true);
  }

  async function submitSignature() {
    const agreement = query.data;
    const canvas = canvasRef.current;
    if (!agreement || agreement.status !== "issued" || !canvas || !hasInk || !consent) return;

    setBusy(true);
    let uploadedPath: string | null = null;

    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) throw new Error("Please sign in again.");

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((file) => {
          if (file) resolve(file);
          else reject(new Error("Could not create signature image."));
        }, "image/png");
      });

      if (blob.size > 1024 * 1024) {
        throw new Error("Signature image exceeds the 1 MiB limit.");
      }

      const path = `${auth.user.id}/${agreement.id}/${crypto.randomUUID()}.png`;
      const upload = await supabase.storage
        .from("agreement-signatures")
        .upload(path, blob, { upsert: false, contentType: "image/png" });

      if (upload.error) throw new Error("Signature upload failed. Please try again.");
      uploadedPath = path;

      const result = await supabase.rpc("sign_rental_agreement", {
        p_agreement: agreement.id,
        p_signature_path: path,
        p_consent: true,
      });

      if (result.error) throw new Error(result.error.message || "Agreement signing failed.");

      await query.refetch();
      toast.success("Rental agreement signed successfully.");
    } catch (error) {
      if (uploadedPath) {
        await supabase.storage.from("agreement-signatures").remove([uploadedPath]);
      }
      toast.error(error instanceof Error ? error.message : "Signing failed.");
    } finally {
      setBusy(false);
    }
  }

  if (query.isLoading)
    return <p className="mt-8 text-sm text-muted-foreground">Loading rental agreement...</p>;
  if (query.error)
    return (
      <p role="alert" className="mt-8 text-sm text-danger">
        Could not load rental agreement.
      </p>
    );

  const agreement = query.data;
  if (!agreement) return null;

  return (
    <section className="mt-10 max-w-3xl border-t pt-6">
      <h2 className="text-lg font-semibold">Rental agreement</h2>
      <p className="mt-1 text-sm text-muted-foreground">Agreement {agreement.agreement_number}</p>

      <dl className="mt-5 grid gap-5 rounded-lg border p-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-muted-foreground">Status</dt>
          <dd className="mt-1 font-medium capitalize">{agreement.status}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Daily rate</dt>
          <dd className="mt-1 font-medium">
            <CurrencyText value={agreement.agreed_daily_rate} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Deposit</dt>
          <dd className="mt-1 font-medium">
            <CurrencyText value={agreement.deposit_amount} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Agreement period</dt>
          <dd className="mt-1 font-medium">
            <DateTimeText value={agreement.start_at} /> – <DateTimeText value={agreement.end_at} />
          </dd>
        </div>
      </dl>

      <div className="mt-5 rounded-lg border p-4">
        <h3 className="font-medium">Terms and conditions</h3>
        <div className="mt-3 whitespace-pre-wrap text-sm leading-6">{agreement.terms_snapshot}</div>
      </div>

      {agreement.status === "issued" && (
        <div className="mt-6 space-y-4">
          <div>
            <h3 className="font-medium">Customer electronic signature</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Draw your signature in the area below.
            </p>
          </div>
          <canvas
            ref={canvasRef}
            width={900}
            height={260}
            className="block w-full touch-none rounded-lg border bg-white"
            onPointerDown={startDrawing}
            onPointerMove={draw}
            onPointerUp={(event) => {
              if (canvasRef.current?.hasPointerCapture(event.pointerId)) {
                canvasRef.current.releasePointerCapture(event.pointerId);
              }
            }}
            onPointerCancel={() => setHasInk(false)}
          />
          <Button type="button" variant="outline" onClick={clearSignature}>
            Clear signature
          </Button>

          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-1"
            />
            <span>
              I have read and agree to the rental agreement and its terms. I understand that
              submitting my electronic signature confirms my acceptance.
            </span>
          </label>

          <Button type="button" onClick={submitSignature} disabled={!hasInk || !consent || busy}>
            {busy ? "Signing agreement..." : "Sign and accept agreement"}
          </Button>
        </div>
      )}

      {agreement.status === "signed" && (
        <p className="mt-5 text-sm font-medium text-success">
          This agreement has been electronically signed.
        </p>
      )}
    </section>
  );
}
