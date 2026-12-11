import { describe, expect, it } from "vitest";
import { canAccess, ROLES } from "@/lib/permissions";
import { inspectionItemsSchema, INSPECTION_ITEMS, pickupInputSchema, returnInputSchema, paymentInputSchema, operationSearchSchema } from "@/lib/schemas";
import { catalogSchema } from "@/lib/customer-schemas";
const id="00000000-0000-4000-8000-000000000001";
const items=INSPECTION_ITEMS.map(item=>({item,condition:"ok" as const}));
describe("final workflow boundaries",()=>{
  it("keeps staff invoices restricted to Finance Officers and Administrators",()=>{
    for(const role of ROLES) expect(canAccess(role,"/staff/invoices")).toBe(role==="finance_officer"||role==="administrator");
  });
  it("requires eight distinct inspection categories",()=>{
    expect(inspectionItemsSchema.safeParse(items).success).toBe(true);
    expect(inspectionItemsSchema.safeParse([...items.slice(0,7),items[0]]).success).toBe(false);
  });
  it("requires customer acknowledgement before pickup",()=>{
    expect(pickupInputSchema.safeParse({reservation:id,odometer:100,fuel:"full",checklist:{items,customer_acknowledged:false}}).success).toBe(false);
  });
  it("rejects negative handover odometer",()=>{
    expect(pickupInputSchema.safeParse({reservation:id,odometer:-1,fuel:"full",checklist:{items,customer_acknowledged:true}}).success).toBe(false);
  });
  it("preserves fractional actual-return seconds",()=>{
    const returnedAt="2026-12-09T01:30:00.500+08:00";
    expect(returnInputSchema.parse({rental:id,odometer:100,fuel:"half",returnedAt,checklist:{items},damage:[]}).returnedAt).toBe(returnedAt);
  });
  it("rejects three-decimal damage assessments",()=>{
    expect(returnInputSchema.safeParse({rental:id,odometer:100,fuel:"half",returnedAt:"2026-12-09T01:30:00+08:00",checklist:{items},damage:[{description:"Door dent",severity:"minor",assessed_cost:100.555}]}).success).toBe(false);
  });
  it("requires positive recorded payment amounts",()=>{
    expect(paymentInputSchema.safeParse({invoice:id,amount:0,method:"cash",paidAt:"2026-12-09T01:30:00+08:00"}).success).toBe(false);
  });
  it("requires a reference for non-cash payment",()=>{
    expect(paymentInputSchema.safeParse({invoice:id,amount:100,method:"bank_transfer",reference:"",paidAt:"2026-12-09T01:30:00+08:00"}).success).toBe(false);
    expect(paymentInputSchema.safeParse({invoice:id,amount:100,method:"bank_transfer",reference:"BANK-123",paidAt:"2026-12-09T01:30:00+08:00"}).success).toBe(true);
  });
  it("bounds URL pagination and rejects arbitrary sort fields",()=>{
    expect(operationSearchSchema.parse({page:"2",sort:"amount"}).page).toBe(2);
    expect(operationSearchSchema.safeParse({sort:"vin"}).success).toBe(false);
    expect(operationSearchSchema.safeParse({page:100001}).success).toBe(false);
  });
  it("supports minimum daily price without accepting negative values",()=>{
    expect(catalogSchema.parse({minPrice:1000}).minPrice).toBe(1000);
    expect(catalogSchema.safeParse({minPrice:-1}).success).toBe(false);
  });
});
