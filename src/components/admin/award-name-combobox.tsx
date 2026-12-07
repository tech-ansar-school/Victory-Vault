import { useState } from "react";
import { Check, CaretUpDown } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useStore, type AwardName } from "@/lib/store";

export function AwardNameCombobox({
  value,
  onChange,
  onSelectAwardName,
}: {
  value: string;
  onChange: (val: string) => void;
  onSelectAwardName: (a: AwardName) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const awardNames = useStore((s) => s.awardNames);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal bg-background"
        >
          {value || "Select or type an award name..."}
          <CaretUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-full p-0"
        align="start"
        style={{ width: "var(--radix-popover-trigger-width)" }}
      >
        <Command>
          <CommandInput
            placeholder="Search award names..."
            value={search}
            onValueChange={(val) => {
              setSearch(val);
              onChange(val);
            }}
          />
          <CommandList>
            <CommandEmpty className="p-2 text-sm text-center">
              <span className="text-muted-foreground block mb-2">No award name found.</span>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => {
                  onChange(search);
                  setOpen(false);
                }}
              >
                Add "{search}"
              </Button>
            </CommandEmpty>
            <CommandGroup>
              {awardNames.map((awn) => (
                <CommandItem
                  key={awn.id}
                  value={awn.name}
                  onSelect={() => {
                    onChange(awn.name);
                    onSelectAwardName(awn);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value.toLowerCase() === awn.name.toLowerCase() ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {awn.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
