import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useMemo, useState } from "react";
import {
  MagnifyingGlass,
  PencilSimple,
  Trash,
  Plus,
  ShieldCheck,
  User,
} from "@phosphor-icons/react";
import { useStore, adminUserActions, type CustomUser } from "@/lib/store";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { DeleteConfirmDialog } from "@/components/admin/delete-confirm-dialog";
import { usePagination } from "@/hooks/use-pagination";
import { PaginationControls } from "@/components/ui/pagination-controls";

export const Route = createFileRoute("/admin/users")({
  component: UsersAdmin,
});

function emptyDraft(): Omit<CustomUser, "id"> & { password?: string } {
  return { email: "", role: "admin", password: "", adminPermissionOnly: false };
}

function UsersAdmin() {
  const currentUser = useStore((s) => s.user);
  const adminUsers = useStore((s) => s.adminUsers);

  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CustomUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<CustomUser | null>(null);
  const [draft, setDraft] = useState<Omit<CustomUser, "id"> & { password?: string }>(emptyDraft());

  // Authorization check: only admin and super_admin can see this page
  const isAuthorized =
    currentUser && (currentUser.role === "admin" || currentUser.role === "super_admin");

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return adminUsers.filter(
      (u) => !q || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q),
    );
  }, [adminUsers, searchQuery]);

  const {
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems: paginatedUsers,
    setCurrentPage,
    setPageSize,
    resetPage,
  } = usePagination({
    items: filtered,
    initialPageSize: 10,
  });

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    resetPage();
  };

  if (!isAuthorized) {
    return (
      <div className="px-8 py-16 text-center max-w-md mx-auto">
        <ShieldCheck className="h-16 w-16 text-destructive mx-auto mb-4" />
        <h2 className="font-display text-2xl font-bold text-foreground">Access Denied</h2>
        <p className="mt-2 text-muted-foreground">
          You do not have permission to view or manage users. Please contact your administrator if
          you require access.
        </p>
      </div>
    );
  }

  function startCreate() {
    setEditing(null);
    setDraft(emptyDraft());
    setOpen(true);
  }

  function startEdit(u: CustomUser) {
    setEditing(u);
    setDraft({ ...u, password: "" }); // Clear password input by default when editing
    setOpen(true);
  }

  async function save() {
    if (!draft.email.trim()) return;
    try {
      if (editing) {
        await adminUserActions.update(editing.id, {
          email: draft.email,
          role: draft.role,
          adminPermissionOnly: draft.adminPermissionOnly,
          ...(draft.password ? { password: draft.password } : {}),
        });
      } else {
        await adminUserActions.create(draft);
        toast.success("User created");
      }
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save user");
    }
  }

  return (
    <div className="px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10 max-w-5xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold">
            User Management
          </h1>
          <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
            Manage administrator and teacher console accounts.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate}>
              <Plus className="h-4 w-4 mr-2" /> New User
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? "Edit User" : "New User"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Email Address</Label>
                <Input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  placeholder="e.g. teacher@school.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{editing ? "New Password (leave empty to keep current)" : "Password"}</Label>
                <Input
                  type="password"
                  value={draft.password}
                  onChange={(e) => setDraft({ ...draft, password: e.target.value })}
                  placeholder="At least 8 characters"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <select
                    value={draft.role}
                    onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                    className="w-full h-9 rounded-md border border-input bg-transparent px-3 text-sm"
                  >
                    <option value="admin">Admin</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </div>
              </div>
              {draft.role === "admin" && (
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox
                    id="adminPermissionOnly"
                    checked={draft.adminPermissionOnly}
                    onCheckedChange={(checked) =>
                      setDraft({ ...draft, adminPermissionOnly: !!checked })
                    }
                  />
                  <div className="grid gap-1.5 leading-none">
                    <Label htmlFor="adminPermissionOnly" className="cursor-pointer font-medium">
                      Admin Permission Only
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Restricts logs visibility & user additions to this administrator only.
                    </p>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={save}>{editing ? "Save changes" : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative mb-6 max-w-sm">
        <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search users by email or role..."
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Privileges</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedUsers.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  {u.email}
                  {currentUser?.email === u.email && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-primary/10 text-primary font-bold">
                      You
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold uppercase tracking-wider ${u.role === "super_admin" ? "bg-primary text-primary-foreground font-bold" : u.role === "admin" ? "bg-secondary text-secondary-foreground" : "bg-slate-100 text-slate-800"}`}
                  >
                    {u.role}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {u.adminPermissionOnly
                    ? "Admin Permission Only (Log Audit Access)"
                    : "Full Console Access"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => startEdit(u)}
                      title="Edit"
                    >
                      <PencilSimple className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      disabled={currentUser?.email === u.email}
                      onClick={() => setUserToDelete(u)}
                      title="Delete"
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                  No users found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <PaginationControls
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          itemLabel="users"
          variant="table"
        />
      </div>

      <DeleteConfirmDialog
        open={!!userToDelete}
        onOpenChange={(isOpen) => !isOpen && setUserToDelete(null)}
        title="Delete User"
        description={
          userToDelete ? (
            <>
              Remove access for user{" "}
              <strong className="text-foreground">{userToDelete.email}</strong>?
            </>
          ) : null
        }
        onConfirm={async () => {
          if (userToDelete) {
            await adminUserActions.remove(userToDelete.id);
            setUserToDelete(null);
          }
        }}
      />
    </div>
  );
}
