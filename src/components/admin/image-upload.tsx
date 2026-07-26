import { useRef, useState } from "react";
import { UploadSimple, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/ui/smart-image";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export function ImageUpload({
  value,
  onChange,
  label = "Photo",
  aspect = "aspect-[4/3]",
}: {
  value: string;
  onChange: (dataUrl: string) => void;
  label?: string;
  aspect?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className={`${aspect} relative rounded-lg border border-dashed border-border bg-muted/40 overflow-hidden flex items-center justify-center`}>
        {value ? (
          <>
            <SmartImage src={value} alt="Preview" fallbackName="Preview" fallbackType="card" className="absolute inset-0 w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => onChange("")}
              className="absolute top-2 right-2 h-7 w-7 rounded-full bg-background/90 border border-border grid place-items-center hover:bg-background"
              aria-label="Remove image"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <div className="text-center px-4">
            <UploadSimple className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">PNG, JPG up to ~2MB. Uploads securely to Firebase Storage.</p>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          try {
            // Generate a unique filename
            const filename = `images/${Date.now()}_${f.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
            const storageRef = ref(storage, filename);
            
            // Upload to Firebase Storage
            await uploadBytes(storageRef, f);
            
            // Retrieve the public download URL
            const url = await getDownloadURL(storageRef);
            onChange(url);
          } catch (err) {
            console.error("Firebase upload failed:", err);
            alert("Failed to upload image. Please check your Firebase rules and config.");
          } finally {
            setBusy(false);
            if (inputRef.current) inputRef.current.value = "";
          }
        }}
      />
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
          <UploadSimple className="h-3.5 w-3.5" /> {value ? "Replace" : "Upload"}
        </Button>
        <input
          type="url"
          placeholder="…or paste an image URL"
          value={(value || "").startsWith("data:") ? "" : (value || "")}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        />
      </div>
    </div>
  );
}