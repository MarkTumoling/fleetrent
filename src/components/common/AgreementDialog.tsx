import { Suspense,useState } from "react";
import { queryOptions,useSuspenseQuery } from "@tanstack/react-query";
import { getAgreement } from "@/services/manage.functions";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatPHP,formatDateTime } from "@/lib/format";
import { ManagedFormDialog } from "./ManagedFormDialog";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { ErrorBoundary } from "./ErrorBoundary";
function Content({id}:{id:string}){const {data}=useSuspenseQuery(queryOptions({queryKey:["agreement",id],queryFn:()=>getAgreement({data:{reservation:id}})}));const [prepare,setPrepare]=useState(false);return <>{data?<><p className="font-semibold">{data.agreement_number} · {data.status}</p><dl className="grid gap-3 sm:grid-cols-2"><div><dt>Daily rate</dt><dd>{formatPHP(data.agreed_daily_rate)}</dd></div><div><dt>Deposit</dt><dd>{formatPHP(data.deposit_amount)}</dd></div><div><dt>Pickup</dt><dd>{formatDateTime(data.start_at)}</dd></div><div><dt>Return</dt><dd>{formatDateTime(data.end_at)}</dd></div></dl><p className="whitespace-pre-wrap border-t pt-4 text-sm leading-6">{data.terms_snapshot}</p></>:<><p className="text-sm text-muted-foreground">No agreement has been issued for this reservation.</p><Button onClick={()=>setPrepare(true)}>Prepare and issue agreement</Button></>}{prepare&&<ManagedFormDialog action="agreement" id={id} initial={{deposit:"0"}} onClose={()=>setPrepare(false)}/>}</>;}
export function AgreementDialog({id,onClose}:{id:string;onClose:()=>void}){return <Dialog open onOpenChange={o=>{if(!o)onClose();}}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>Rental agreement</DialogTitle><DialogDescription>Approved reservation preparation</DialogDescription></DialogHeader><ErrorBoundary><Suspense fallback={<LoadingSkeleton rows={4}/>}><Content id={id}/></Suspense></ErrorBoundary></DialogContent></Dialog>;}
