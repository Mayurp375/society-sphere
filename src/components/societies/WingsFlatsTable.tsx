import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';

interface WingsFlatsTableProps {
  wings: string[];
  flats: string[];
  onAddWing: () => void;
  onAddFlat: () => void;
  onUpdateWing: (index: number, value: string) => void;
  onUpdateFlat: (index: number, value: string) => void;
  onRemoveWing: (index: number) => void;
  onRemoveFlat: (index: number) => void;
}

export const WingsFlatsTable = ({
  wings,
  flats,
  onAddWing,
  onAddFlat,
  onUpdateWing,
  onUpdateFlat,
  onRemoveWing,
  onRemoveFlat,
}: WingsFlatsTableProps) => {
  const [editingCell, setEditingCell] = useState<{ wing: number; flat: number } | null>(null);
  const [cellValues, setCellValues] = useState<Record<string, string>>({});

  const getCellValue = (wingIndex: number, flatIndex: number) => {
    const key = `${wingIndex}-${flatIndex}`;
    return cellValues[key] || `${wings[wingIndex]}-${flats[flatIndex]}`;
  };

  const updateCellValue = (wingIndex: number, flatIndex: number, value: string) => {
    const key = `${wingIndex}-${flatIndex}`;
    setCellValues(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="sticky left-0 z-10 bg-background">Flat / Wing</TableHead>
              {wings.map((wing, idx) => (
                <TableHead key={idx} className="min-w-[150px]">
                  <div className="flex items-center gap-2">
                    <Input
                      value={wing}
                      onChange={(e) => onUpdateWing(idx, e.target.value)}
                      className="h-8 text-sm"
                      placeholder={`Wing ${idx + 1}`}
                    />
                    {wings.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => onRemoveWing(idx)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </TableHead>
              ))}
              {wings.length < 15 && (
                <TableHead className="w-[60px]">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={onAddWing}
                    title="Add Wing Column"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {flats.map((flat, flatIdx) => (
              <TableRow key={flatIdx}>
                <TableCell className="sticky left-0 z-10 bg-background font-medium">
                  <div className="flex items-center gap-2">
                    <Input
                      value={flat}
                      onChange={(e) => onUpdateFlat(flatIdx, e.target.value)}
                      className="h-8 text-sm"
                      placeholder={`Flat ${flatIdx + 1}`}
                    />
                    {flats.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => onRemoveFlat(flatIdx)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </TableCell>
                {wings.map((wing, wingIdx) => (
                  <TableCell
                    key={wingIdx}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => setEditingCell({ wing: wingIdx, flat: flatIdx })}
                  >
                    {editingCell?.wing === wingIdx && editingCell?.flat === flatIdx ? (
                      <Input
                        autoFocus
                        value={getCellValue(wingIdx, flatIdx)}
                        onChange={(e) => updateCellValue(wingIdx, flatIdx, e.target.value)}
                        onBlur={() => setEditingCell(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setEditingCell(null);
                        }}
                        className="h-8 text-sm"
                      />
                    ) : (
                      <div className="text-sm">{getCellValue(wingIdx, flatIdx)}</div>
                    )}
                  </TableCell>
                ))}
                {wings.length < 15 && <TableCell />}
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={wings.length + (wings.length < 15 ? 2 : 1)}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onAddFlat}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Flat Row
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
      <div className="text-sm text-muted-foreground">
        <p>• Click on any cell to edit flat details</p>
        <p>• Maximum 15 wing columns allowed</p>
        <p>• Use + buttons to add wings or flats</p>
      </div>
    </div>
  );
};
