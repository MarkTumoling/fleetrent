import { Suspense,useState } from "react";
import { queryOptions,useSuspenseQuery } from "@tanstack/react-query";
import { getMaintenanceSchedules } from "@/services/manage.functions";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DataTable } from "./DataTable";
import { ManagedFormDialog } from "./ManagedFormDialog";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { ErrorBoundary } from "./ErrorBoundary";
function Schedules(){const [page,setPage]=useState(1);const {data}=useSuspenseQuery(queryOptions({queryKey:["schedules",page],queryFn:()=>getMaintenanceSchedules({data:{page}})}));const [edit,setEdit]=useState<{id:string|null;initial:Record<string,unknown>}|null>(null);return <><Button onClick={()=>setEdit({id:null,initial:{active:true}})}>Add schedule</Button><DataTable rows={data.rows} rowKey={r=>r.id} total={data.total} page={page} pageSize={20} onPageChange={setPage} columns={[{key:"vehicle",header:"Vehicle",cell:r=>r.vehicles?.plate_number??"Vehicle"},{key:"task",header:"Task",cell:r=>r.task},{key:"due",header:"Next due",cell:r=>r.next_due_date??"—"},{key:"edit",header:"",cell:r=><Button variant="outline" size="sm" onClick={()=>setEdit({id:r.id,initial:{vehicle:r.vehicle_id,task:r.task,days:String(r.interval_days??""),km:String(r.interval_km??""),due:r.next_due_date??"",active:r.active}})}>Edit</Button>}]} emptyTitle="No maintenance schedules"/>{edit&&<ManagedFormDialog action="schedule" id={edit.id} initial={edit.initial} onClose={()=>setEdit(null)}/>}</>;}
export function ScheduleDialog({onClose}:{onClose:()=>void}){return <Dialog open onOpenChange={o=>{if(!o)onClose();}}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl"><DialogHeader><DialogTitle>Maintenance schedules</DialogTitle><DialogDescription>Fleet Manager recurring service intervals</DialogDescription></DialogHeader><ErrorBoundary><Suspense fallback={<LoadingSkeleton rows={5}/>}><Schedules/></Suspense></ErrorBoundary></DialogContent></Dialog>;}
