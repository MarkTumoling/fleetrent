import { queryOptions } from "@tanstack/react-query";
import {
  getPublicCatalog,
  getCustomerCatalog,
  getPublicVehicle,
  getCustomerVehicle,
} from "./catalog.functions";
import {
  getCustomerProfile,
  getCustomerOverview,
  listCustomerReservations,
  getCustomerReservation,
  getCustomerAgreement,
  listCustomerRentals,
  listCustomerInvoices,
  getCustomerInvoice,
} from "./customer.functions";
import type { CatalogSearch, CustomerSearch } from "@/lib/customer-schemas";
import type { CatalogResult, VehicleResult } from "@/lib/public-catalog";
export const catalogOptions = (search: CatalogSearch, customer = false) =>
  queryOptions<CatalogResult>({
    queryKey: ["catalog", "published-only", customer, search],
    queryFn: () =>
      customer ? getCustomerCatalog({ data: search }) : getPublicCatalog({ data: search }),
    staleTime: 0,
  });
export const vehicleOptions = (id: string, customer = false) =>
  queryOptions<VehicleResult>({
    queryKey: ["vehicle", "published-only", customer, id],
    queryFn: () =>
      customer ? getCustomerVehicle({ data: { id } }) : getPublicVehicle({ data: { id } }),
    staleTime: 0,
  });
export const profileOptions = queryOptions({
  queryKey: ["customer-profile"],
  queryFn: () => getCustomerProfile(),
  staleTime: 0,
});
export const overviewOptions = queryOptions({
  queryKey: ["customer-overview"],
  queryFn: () => getCustomerOverview(),
  staleTime: 0,
});
export const reservationsOptions = (s: CustomerSearch) =>
  queryOptions({
    queryKey: ["customer-reservations", s],
    queryFn: () => listCustomerReservations({ data: s }),
    staleTime: 0,
  });
export const reservationOptions = (id: string) =>
  queryOptions({
    queryKey: ["customer-reservation", id],
    queryFn: () => getCustomerReservation({ data: { id } }),
    staleTime: 0,
  });
export const agreementOptions = (id: string) =>
  queryOptions({
    queryKey: ["customer-agreement", id],
    queryFn: () => getCustomerAgreement({ data: { id } }),
    staleTime: 0,
  });
export const rentalsOptions = (s: CustomerSearch) =>
  queryOptions({
    queryKey: ["customer-rentals", s],
    queryFn: () => listCustomerRentals({ data: s }),
    staleTime: 0,
  });
export const invoicesOptions = (s: CustomerSearch) =>
  queryOptions({
    queryKey: ["customer-invoices", s],
    queryFn: () => listCustomerInvoices({ data: s }),
    staleTime: 0,
  });
export const invoiceOptions = (id: string, page: number) =>
  queryOptions({
    queryKey: ["customer-invoice", id, page],
    queryFn: () => getCustomerInvoice({ data: { id, page } }),
    staleTime: 0,
  });
