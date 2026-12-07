import { useRef, useState } from "react";
import {
  UploadSimple,
  X,
  WarningCircle,
  CircleNotch,
  Image as ImageIcon,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { compressImage } from "@/lib/image-utils";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function ImageUpload({
  value,
  onChange,
  label = "Photo",
  aspect = "aspect-[4/3]",
  fallbackName = "Preview",
}: {
  value: string;
  onChange: (dataUrl: string) => void;
  label?: string;
  aspect?: string;
  fallbackName?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [busyMessage, setBusyMessage] = useState("");

  // Storage constraint error alert state
  const [errorModal, setErrorModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    fallbackDataUrl?: string;
  }>({
    open: false,
    title: "",
    message: "",
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    setBusy(true);
    setBusyMessage("Auto-compressing image...");

    let compressedBlob: Blob = f;
    let fallbackBase64 = "";

    try {
      // Step 1: Automatically compress image client-side while maintaining high resolution (up to 2048px)
      const { blob } = await compressImage(f, 2048, 0.85, (progress) => {
        setBusyMessage(`Compressing image (${progress}%)...`);
      });
      compressedBlob = blob;

      // Prepare fallback data url in case cloud storage fails
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => resolve("");
        reader.readAsDataURL(compressedBlob);
      });
      fallbackBase64 = await base64Promise;

      // Step 2: Upload to Firebase Storage
      if (!storage) {
        setErrorModal({
          open: true,
          title: "Cloud storage not set up",
          message:
            "Image cloud storage is not configured yet. You can save the optimized image directly instead.",
          fallbackDataUrl: fallbackBase64 || undefined,
        });
        return;
      }
      setBusyMessage("Uploading to cloud storage...");
      const filename = `images/${Date.now()}_${f.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const storageRef = ref(storage, filename);

      await uploadBytes(storageRef, compressedBlob, {
        contentType: compressedBlob.type || "image/jpeg",
      });

      // Step 3: Get public URL
      const url = await getDownloadURL(storageRef);
      onChange(url);

      const origMB = (f.size / (1024 * 1024)).toFixed(1);
      const compKB = Math.round(compressedBlob.size / 1024);
      if (f.size > compressedBlob.size && f.size > 1024 * 1024) {
        toast.success(`Image auto-compressed (${origMB}MB → ${compKB}KB) & uploaded!`);
      } else {
        toast.success("Image uploaded successfully");
      }
    } catch (err: any) {
      console.error("Image upload failed:", err);

      setErrorModal({
        open: true,
        title: "Image Upload Alert",
        message:
          "Could not upload image to cloud storage due to network or storage limits. You can apply the optimized local copy or try again.",
        fallbackDataUrl: fallbackBase64 || undefined,
      });
    } finally {
      setBusy(false);
      setBusyMessage("");
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <div
        className={`${aspect} relative rounded-lg border border-dashed border-border bg-muted/40 overflow-hidden flex items-center justify-center`}
      >
        {busy ? (
          <div className="text-center px-4 space-y-2">
            <CircleNotch className="h-6 w-6 mx-auto text-primary animate-spin" />
            <p className="text-xs text-muted-foreground font-medium">
              {busyMessage || "Processing image..."}
            </p>
          </div>
        ) : value ? (
          <>
            <SmartImage
              src={value}
              alt={fallbackName}
              fallbackName={fallbackName}
              fallbackType="card"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => onChange("")}
              className="absolute top-2 right-2 h-7 w-7 rounded-full bg-background/90 border border-border grid place-items-center hover:bg-background transition-colors"
              aria-label="Remove image"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <div className="text-center px-4">
            <UploadSimple className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">PNG, JPG. Auto-compressed & optimized.</p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="h-8.5 rounded-lg text-xs"
        >
          {busy ? (
            <>
              <CircleNotch className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Processing...
            </>
          ) : (
            <>
              <UploadSimple className="h-3.5 w-3.5 mr-1.5" /> {value ? "Replace" : "Upload"}
            </>
          )}
        </Button>
        <input
          type="url"
          placeholder="…or paste an image URL"
          value={(value || "").startsWith("data:") ? "" : value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 h-8.5 rounded-lg border border-input bg-transparent px-3 text-xs"
        />
      </div>

      {/* Storage MP / Constraint Alert Dialog */}
      <AlertDialog
        open={errorModal.open}
        onOpenChange={(open) => setErrorModal((prev) => ({ ...prev, open }))}
      >
        <AlertDialogContent className="max-w-[390px] rounded-2xl border border-border/80 bg-card p-5 shadow-xl sm:rounded-2xl">
          <AlertDialogHeader className="space-y-2 text-left">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <WarningCircle className="h-4 w-4" />
              </div>
              <AlertDialogTitle className="text-sm font-semibold tracking-tight text-foreground">
                {errorModal.title}
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
              {errorModal.message}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-4 flex flex-row items-center justify-end gap-2 sm:space-x-0">
            <AlertDialogCancel className="h-8 rounded-lg px-3 text-xs font-medium border-border/60 hover:bg-muted/60 transition-colors m-0">
              Dismiss
            </AlertDialogCancel>
            {errorModal.fallbackDataUrl && (
              <AlertDialogAction
                onClick={() => {
                  if (errorModal.fallbackDataUrl) {
                    onChange(errorModal.fallbackDataUrl);
                    toast.success("Applied optimized local image");
                  }
                }}
                className="h-8 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground px-3.5 text-xs font-semibold shadow-none transition-colors"
              >
                Use Local Optimized
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
