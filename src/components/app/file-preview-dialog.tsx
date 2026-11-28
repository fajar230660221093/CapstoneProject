"use client";

import { useState } from "react";
import { Download, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface FilePreviewDialogProps {
  fileName: string;
  mimeType: string | null;
  previewUrl: string | null;
  /** Jika diberikan, tombol unduh akan ditampilkan. */
  downloadUrl?: string | null;
  fileSizeLabel?: string | null;
}

function isImage(mimeType: string | null) {
  return Boolean(mimeType?.startsWith("image/"));
}

function isPdf(mimeType: string | null) {
  return mimeType === "application/pdf";
}

function canPreview(mimeType: string | null) {
  return isImage(mimeType) || isPdf(mimeType);
}

export function FilePreviewDialog({
  fileName,
  mimeType,
  previewUrl,
  downloadUrl,
  fileSizeLabel,
}: FilePreviewDialogProps) {
  const [open, setOpen] = useState(false);
  const previewable = canPreview(mimeType);
  const showDownload = Boolean(downloadUrl);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Eye className="size-4" aria-hidden />
          Pratinjau
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-4xl max-h-[calc(100dvh-2rem)] overflow-hidden flex flex-col">
        <DialogHeader className="pr-10">
          <DialogTitle className="truncate" title={fileName}>
            {fileName}
          </DialogTitle>
          <DialogDescription>
            {fileSizeLabel ? fileSizeLabel : "Pratinjau berkas"}
            {mimeType ? ` • ${mimeType}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-auto rounded-lg border bg-muted/20">
          {!previewUrl ? (
            <div className="flex min-h-56 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <FileText className="size-8" aria-hidden />
              <p>Tautan pratinjau tidak tersedia.</p>
            </div>
          ) : previewable ? (
            isImage(mimeType) ? (
              <div className="flex min-h-56 items-center justify-center p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- signed URL privat; next/image butuh konfigurasi remote */}
                <img
                  src={previewUrl}
                  alt={`Pratinjau ${fileName}`}
                  className="max-h-[70dvh] w-auto max-w-full rounded-md object-contain"
                />
              </div>
            ) : (
              <iframe
                src={previewUrl}
                title={`Pratinjau ${fileName}`}
                className="h-[70dvh] w-full rounded-md bg-white"
              />
            )
          ) : (
            <div className="flex min-h-56 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <FileText className="size-8" aria-hidden />
              <p>Pratinjau tidak tersedia untuk tipe berkas ini.</p>
              {showDownload ? (
                <p>Silakan unduh berkas untuk membukanya.</p>
              ) : null}
            </div>
          )}
        </div>

        {showDownload && downloadUrl ? (
          <div className="flex justify-end gap-2 pt-1">
            <Button asChild variant="outline">
              <a href={downloadUrl} target="_blank" rel="noreferrer">
                <Download className="size-4" aria-hidden />
                Unduh
              </a>
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
