import { Button } from "@/components/tahoeui/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/tahoeui/ui/dialog"

interface ApprovalDialogProps {
  open: boolean
  message: string
  onApprove: () => void
  onDecline: () => void
}

export function ApprovalDialog({
  open,
  message,
  onApprove,
  onDecline,
}: ApprovalDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onDecline()
      }}
    >
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Apply these changes?</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" onClick={onDecline}>
            Decline
          </Button>
          <Button variant="primary" onClick={onApprove}>
            Approve
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
