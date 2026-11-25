import { createFileRoute } from "@tanstack/react-router";
import { StaffLayout } from "@/components/layouts/StaffLayout";

export const Route = createFileRoute("/staff")({ component: StaffLayout });
