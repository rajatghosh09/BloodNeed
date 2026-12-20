"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Pencil,
  Trash2,
  Plus,
  Droplet,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import {
  useBloodInventory,
  AddBlood,
  DeleteBlood,
  UpdateBlood,
} from "@/hooks/admin.inventory";

interface InventoryItem {
  id: string;
  blood_group: string;
  units_available: number;
  created_at?: string;
  last_updated?: string;
}

const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

const formatDate = (dateString?: string) => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const InventorySkeleton = () => (
  <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8 animate-pulse">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-slate-200/80" />
        <div className="h-4 w-72 rounded-md bg-slate-200/60" />
      </div>
      <div className="h-10 w-36 rounded-xl bg-slate-200/80" />
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-28 rounded-2xl border border-slate-200/70 bg-white" />
      ))}
    </div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
      {BLOOD_GROUPS.map((g) => (
        <div key={g} className="h-28 rounded-2xl border border-slate-200/70 bg-white" />
      ))}
    </div>
    <div className="h-80 rounded-2xl border border-slate-200/70 bg-white" />
  </div>
);

const Inventory = () => {
  const { data: inventoryData, isLoading } = useBloodInventory();
  const addBlood = AddBlood();
  const updateBlood = UpdateBlood();
  const deleteBlood = DeleteBlood();

  const [open, setOpen] = useState(false);
  const [editData, setEditData] = useState<InventoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [bloodGroup, setBloodGroup] = useState("");
  const [units, setUnits] = useState("");

  const inventory = useMemo(
    () => (inventoryData as InventoryItem[]) || [],
    [inventoryData]
  );

  const isEdit = !!editData;

  const stats = useMemo(() => {
    const totalUnits = inventory.reduce(
      (sum, item) => sum + Number(item.units_available || 0),
      0
    );
    const stockedGroups = BLOOD_GROUPS.filter((g) => {
      const found = inventory.find((i) => i.blood_group === g);
      return (found?.units_available || 0) > 0;
    }).length;
    const lowStockCount = BLOOD_GROUPS.filter((g) => {
      const found = inventory.find((i) => i.blood_group === g);
      return (found?.units_available || 0) <= 2;
    }).length;
    return { totalUnits, stockedGroups, lowStockCount };
  }, [inventory]);

  const openAddDialog = (presetGroup = "") => {
    setEditData(null);
    setBloodGroup(presetGroup);
    setUnits("");
    setOpen(true);
  };

  const openEditDialog = (item: InventoryItem) => {
    setEditData(item);
    setBloodGroup(item.blood_group);
    setUnits(item.units_available.toString());
    setOpen(true);
  };

  const handleSubmit = () => {
    const lastUpdated = new Date().toISOString();
    const payload = {
      blood_group: bloodGroup,
      units_available: Number(units),
      last_updated: lastUpdated,
    };

    if (isEdit) {
      updateBlood.mutate(payload, {
        onSuccess: () => {
          setOpen(false);
          setEditData(null);
          setBloodGroup("");
          setUnits("");
        },
      });
    } else {
      addBlood.mutate(payload, {
        onSuccess: () => {
          setOpen(false);
          setEditData(null);
          setBloodGroup("");
          setUnits("");
        },
      });
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteBlood.mutate(deleteTarget.blood_group, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  if (isLoading) return <InventorySkeleton />;

  const isSubmitting = addBlood.isPending || updateBlood.isPending;

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header Row */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Blood Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track real-time stock levels and update available units across all blood groups.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAddDialog()}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-4 text-sm font-semibold text-white shadow-sm shadow-red-600/20 transition-all hover:from-red-700 hover:to-rose-700"
        >
          <Plus className="h-4 w-4" />
          Add Blood Units
        </button>
      </motion.div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Units
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {stats.totalUnits}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-100">
            <Droplet className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Groups Stocked
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {stats.stockedGroups}
              <span className="ml-1 text-base font-semibold text-slate-400">
                / 8
              </span>
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Low Stock Alerts
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 tabular-nums">
              {stats.lowStockCount}
            </p>
          </div>
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${
              stats.lowStockCount > 0
                ? "bg-amber-50 text-amber-600 ring-amber-200/70"
                : "bg-emerald-50 text-emerald-600 ring-emerald-200/70"
            }`}
          >
            {stats.lowStockCount > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </div>
        </div>
      </div>

      {/* Live Stock Grid (8 blood groups) */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Stock Levels by Blood Group
          </h2>
          <span className="text-xs font-medium text-slate-400">
            Click a group to quickly restock or edit
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {BLOOD_GROUPS.map((group) => {
            const found = inventory.find((item) => item.blood_group === group);
            const groupUnits = Number(found?.units_available || 0);
            const isLow = groupUnits <= 2;

            return (
              <button
                key={group}
                type="button"
                onClick={() => (found ? openEditDialog(found) : openAddDialog(group))}
                className={`group relative flex flex-col items-center rounded-2xl border p-4 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  isLow
                    ? "border-red-200/80 bg-red-50/50 hover:border-red-300"
                    : "border-slate-200/80 bg-white hover:border-slate-300"
                }`}
              >
                {isLow && (
                  <span
                    className="absolute right-2.5 top-2.5 flex h-2.5 w-2.5"
                    title="Low Stock"
                  >
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
                  </span>
                )}

                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm font-extrabold ${
                    isLow
                      ? "bg-white text-red-600 ring-1 ring-red-200/80"
                      : "bg-slate-50 text-slate-700 ring-1 ring-slate-200/80"
                  }`}
                >
                  {group}
                </span>

                <p
                  className={`mt-2.5 text-2xl font-extrabold tabular-nums ${
                    isLow ? "text-red-600" : "text-slate-900"
                  }`}
                >
                  {groupUnits}
                </p>
                <span className="text-[11px] font-medium text-slate-500">
                  {groupUnits === 1 ? "unit" : "units"}
                </span>

                <span
                  className={`mt-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    groupUnits === 0
                      ? "bg-red-100 text-red-700"
                      : isLow
                      ? "bg-amber-100 text-amber-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {groupUnits === 0 ? "Empty" : isLow ? "Low Stock" : "Healthy"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Inventory Records
            </h2>
            <p className="text-xs text-slate-500">
              {inventory.length} blood group {inventory.length === 1 ? "record" : "records"} stored
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="border-b border-slate-100 bg-slate-50/70 hover:bg-slate-50/70">
                <TableHead className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Blood Group
                </TableHead>
                <TableHead className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Available Units
                </TableHead>
                <TableHead className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Status
                </TableHead>
                <TableHead className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Created
                </TableHead>
                <TableHead className="px-6 py-3.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Last Updated
                </TableHead>
                <TableHead className="px-6 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody className="divide-y divide-slate-100">
              {inventory.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-14 text-center text-sm text-slate-500"
                  >
                    No inventory records found. Click &quot;Add Blood Units&quot; to create one.
                  </TableCell>
                </TableRow>
              )}

              {inventory.map((item) => {
                const isLow = item.units_available <= 2;
                return (
                  <TableRow
                    key={item.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <TableCell className="px-6 py-4">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-sm font-extrabold text-red-700 ring-1 ring-red-100">
                        {item.blood_group}
                      </span>
                    </TableCell>

                    <TableCell className="px-6 py-4">
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {item.units_available}
                      </span>
                      <span className="ml-1 text-xs text-slate-500">
                        {item.units_available === 1 ? "unit" : "units"}
                      </span>
                    </TableCell>

                    <TableCell className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                          item.units_available === 0
                            ? "bg-red-50 text-red-700 ring-red-200/80"
                            : isLow
                            ? "bg-amber-50 text-amber-700 ring-amber-200/80"
                            : "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.units_available === 0
                              ? "bg-red-500"
                              : isLow
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                          }`}
                        />
                        {item.units_available === 0
                          ? "Empty"
                          : isLow
                          ? "Low Stock"
                          : "Healthy"}
                      </span>
                    </TableCell>

                    <TableCell className="px-6 py-4 text-sm text-slate-500">
                      {formatDate(item.created_at)}
                    </TableCell>

                    <TableCell className="px-6 py-4 text-sm text-slate-500">
                      {formatDate(item.last_updated)}
                    </TableCell>

                    <TableCell className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditDialog(item)}
                          title="Edit units"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          title="Delete group"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-2xl sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-600">
                <Droplet className="h-4 w-4" />
              </span>
              {isEdit ? "Update Blood Units" : "Add Blood to Inventory"}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Set the exact available units for this blood group."
                : "Select a blood group and enter the units to add."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Blood Group
              </label>
              <Select value={bloodGroup} onValueChange={setBloodGroup}>
                <SelectTrigger
                  className={`rounded-xl ${
                    isEdit ? "cursor-not-allowed bg-slate-100 opacity-70" : ""
                  }`}
                >
                  <SelectValue placeholder="Select Blood Group" />
                </SelectTrigger>
                <SelectContent>
                  {BLOOD_GROUPS.map((g) => (
                    <SelectItem
                      key={g}
                      value={g}
                      disabled={isEdit && g !== editData?.blood_group}
                    >
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Units Available
              </label>
              <Input
                type="number"
                min="0"
                placeholder="Enter number of units"
                value={units}
                onChange={(e) => setUnits(e.target.value)}
                className="h-11 rounded-xl text-base font-semibold"
              />
            </div>

            <DialogFooter className="gap-2 pt-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={!bloodGroup || units === "" || isSubmitting}
                className="rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white hover:from-red-700 hover:to-rose-700"
              >
                {isSubmitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                {isEdit ? "Save Changes" : "Add to Inventory"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(isOpen) => {
          if (!isOpen && !deleteBlood.isPending) setDeleteTarget(null);
        }}
      >
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-slate-900">
              Delete inventory record?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to remove blood group{" "}
              <span className="font-semibold text-slate-900">
                {deleteTarget?.blood_group}
              </span>{" "}
              ({deleteTarget?.units_available} units) from inventory? This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteBlood.isPending}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteBlood.isPending}
              className="gap-1.5 rounded-xl"
            >
              {deleteBlood.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Inventory;
