import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface WingData {
  name: string;
  flatsCount: number;
  shopsCount: number;
}

interface WingsFlatsShopsTableProps {
  wings: WingData[];
  onUpdate: (wings: WingData[]) => void;
}

export const WingsFlatsShopsTable: React.FC<WingsFlatsShopsTableProps> = ({ wings, onUpdate }) => {
  const [localWings, setLocalWings] = useState<WingData[]>(wings);

  useEffect(() => {
    setLocalWings(wings);
  }, [wings]);

  const handleAddWing = () => {
    const newWing: WingData = {
      name: `Wing ${String.fromCharCode(65 + localWings.length)}`,
      flatsCount: 0,
      shopsCount: 0,
    };
    const updated = [...localWings, newWing];
    setLocalWings(updated);
    onUpdate(updated);
  };

  const handleRemoveWing = (index: number) => {
    const updated = localWings.filter((_, i) => i !== index);
    setLocalWings(updated);
    onUpdate(updated);
  };

  const handleUpdateWing = (index: number, field: keyof WingData, value: string | number) => {
    const updated = localWings.map((wing, i) => {
      if (i === index) {
        return { ...wing, [field]: value };
      }
      return wing;
    });
    setLocalWings(updated);
    onUpdate(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Wings & Flats/Shops Configuration</h3>
        <Button onClick={handleAddWing} size="sm" variant="outline">
          <Plus className="h-4 w-4 mr-2" />
          Add Wing
        </Button>
      </div>

      <ScrollArea className="h-[400px] rounded-md border">
        <div className="min-w-full">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 bg-background z-10">
              <tr className="border-b">
                <th className="text-left p-4 font-semibold">Wing Name</th>
                <th className="text-left p-4 font-semibold">Count of Flats</th>
                <th className="text-left p-4 font-semibold">Count of Shops</th>
                <th className="text-center p-4 font-semibold w-20">Actions</th>
              </tr>
            </thead>
            <tbody>
              {localWings.map((wing, index) => (
                <tr key={index} className="border-b hover:bg-muted/50">
                  <td className="p-4">
                    <Input
                      value={wing.name}
                      onChange={(e) => handleUpdateWing(index, 'name', e.target.value)}
                      className="max-w-[200px]"
                      placeholder="Wing name"
                    />
                  </td>
                  <td className="p-4">
                    <Input
                      type="number"
                      min="0"
                      value={wing.flatsCount}
                      onChange={(e) => handleUpdateWing(index, 'flatsCount', parseInt(e.target.value) || 0)}
                      className="max-w-[120px]"
                      placeholder="0"
                    />
                  </td>
                  <td className="p-4">
                    <Input
                      type="number"
                      min="0"
                      value={wing.shopsCount}
                      onChange={(e) => handleUpdateWing(index, 'shopsCount', parseInt(e.target.value) || 0)}
                      className="max-w-[120px]"
                      placeholder="0"
                    />
                  </td>
                  <td className="p-4 text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveWing(index)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {localWings.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-muted-foreground">
                    No wings added yet. Click "Add Wing" to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ScrollArea>

      <div className="text-sm text-muted-foreground">
        Total: {localWings.length} wing(s), {localWings.reduce((sum, w) => sum + w.flatsCount, 0)} flat(s), {localWings.reduce((sum, w) => sum + w.shopsCount, 0)} shop(s)
      </div>
    </div>
  );
};
