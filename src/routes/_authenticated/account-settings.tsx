import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { passwordSchema } from "@/lib/auth-schemas";
import { pageMeta } from "@/lib/customer-schemas";
import { updateRecoveredPassword } from "@/services/auth-client";
import { useSession } from "@/components/common/SessionContext";
import { useSignOut } from "@/components/common/useSignOut";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
export const Route=createFileRoute("/_authenticated/account-settings")({head:()=>pageMeta("Account settings","Manage your FleetRent account password and session."),component:Page});
function Page(){const {user}=useSession();const signOut=useSignOut();const [password,setPassword]=useState("");const [confirm,setConfirm]=useState("");const [pending,setPending]=useState(false);const [error,setError]=useState("");return <main className="mx-auto max-w-3xl px-4 py-8"><PageHeader title="Account settings" description={user?.email ?? ""}/><section className="border-y py-6"><h2 className="mb-4 text-xl font-semibold">Change password</h2><form className="space-y-4" onSubmit={e=>{e.preventDefault();setError("");const parsed=passwordSchema.safeParse(password);if(!parsed.success){setError(parsed.error.issues[0]?.message??"Check your password.");return;}if(password!==confirm){setError("Passwords do not match.");return;}setPending(true);}}><div><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required/></div><div><Label htmlFor="confirm-password">Confirm new password</Label><Input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required/></div>{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit">Change password</Button></form></section><section className="flex flex-wrap justify-between gap-4 py-6"><Button asChild variant="outline"><Link to="/account-status">My account</Link></Button><Button variant="outline" onClick={()=>void signOut()}>Sign out</Button></section><ConfirmDialog open={pending} onOpenChange={setPending} title="Change your password?" description="Save the new password for this account." confirmLabel="Save password" destructive={false} onConfirm={async()=>{try{await updateRecoveredPassword(password);setPassword("");setConfirm("");toast.success("Password changed.");}catch(cause){const message=cause instanceof Error?cause.message:"Password could not be changed.";setError(message);toast.error(message);throw cause;}}}/></main>;}
