import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Trash2, Save } from 'lucide-react';
import { toast } from 'sonner';

interface WingData {
  name: string;
  flatsCount: number;
  shopsCount: number;
}

interface WingsFlatsShopsTableProps {
  wings: string[];
  flatsAndShops?: string | null;
  onSave: (flatsAndShops: string) => Promise<void>;
}

export default function WingsFlatsShopsTable({ 
  wings, 
  flatsAndShops,
  onSave 
}: WingsFlatsShopsTableProps) {
  const [wingsData, setWingsData] = useState<WingData[]>([]);
  const [newWingName, setNewWingName] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Parse flats_and_shops string format: "Wing A:12:0,Wing B:10:2"
  useEffect(() => {
    if (flatsAndShops) {
      try {
        const parsed = flatsAndShops.split(',').map(entry => {
          const [name, flatsCount, shopsCount] = entry.split(':');
          return {
            name: name || '',
            flatsCount: parseInt(flatsCount || '0', 10),
            shopsCount: parseInt(shopsCount || '0', 10),
          };
        });
        setWingsData(parsed);
      } catch (error) {
        console.error('Error parsing flats_and_shops:', error);
        // Initialize from wings if parsing fails
        initializeFromWings();
      }
    } else {
      // Initialize from wings if no flats_and_shops data
      initializeFromWings();
    }
  }, [wings, flatsAndShops]);

  const initializeFromWings = () => {
    if (wings && wings.length > 0) {
      const initialData = wings.map(wing => ({
        name: wing,
        flatsCount: 0,
        shopsCount: 0,
      }));
      setWingsData(initialData);
    }
  };

  const handleAddWing = () => {
    if (!newWingName.trim()) {
      toast.error('Please enter a wing name');
      return;
    }

    if (wingsData.some(w => w.name === newWingName.trim())) {
      toast.error('Wing name already exists');
      return;
    }

    setWingsData([...wingsData, {
      name: newWingName.trim(),
      flatsCount: 0,
      shopsCount: 0,
    }]);
    setNewWingName('');
    setIsEditing(true);
  };

  const handleRemoveWing = (index: number) => {
    const newData = wingsData.filter((_, i) => i !== index);
    setWingsData(newData);
    setIsEditing(true);
  };

  const handleUpdateFlatsCount = (index: number, value: string) => {
    const count = parseInt(value, 10) || 0;
    const newData = [...wingsData];
    newData[index].flatsCount = count;
    setWingsData(newData);
    setIsEditing(true);
  };

  const handleUpdateShopsCount = (index: number, value: string) => {
    const count = parseInt(value, 10) || 0;
    const newData = [...wingsData];
    newData[index].shopsCount = count;
    setWingsData(newData);
    setIsEditing(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Convert to format: "Wing A:12:0,Wing B:10:2"
      const formattedString = wingsData
        .map(w => `${w.name}:${w.flatsCount}:${w.shopsCount}`)
        .join(',');
      
      await onSave(formattedString);
      setIsEditing(false);
      toast.success('Wings and flats/shops data saved successfully');
    } catch (error) {
      console.error('Error saving wings data:', error);
      toast.error('Failed to save wings data');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input
          placeholder="Enter wing name (e.g., Wing A)"
          value={newWingName}
          onChange={(e) => setNewWingName(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleAddWing()}
          className="max-w-xs"
        />
        <Button onClick={handleAddWing} size="sm" variant="outline">
          <Plus className="h-4 w-4 mr-1" />
          Add Wing
        </Button>
        {isEditing && (
          <Button 
            onClick={handleSave} 
            size="sm" 
            disabled={isSaving}
            className="ml-auto"
          >
            <Save className="h-4 w-4 mr-1" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        )}
      </div>

      <ScrollArea className="h-[400px] border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40%]">Wing Name</TableHead>
              <TableHead className="w-[25%]">Count of Flats</TableHead>
              <TableHead className="w-[25%]">Count of Shops</TableHead>
              <TableHead className="w-[10%] text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {wingsData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No wings added yet. Add a wing to get started.
                </TableCell>
              </TableRow>
            ) : (
              wingsData.map((wing, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{wing.name}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      value={wing.flatsCount}
                      onChange={(e) => handleUpdateFlatsCount(index, e.target.value)}
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min="0"
                      value={wing.shopsCount}
                      onChange={(e) => handleUpdateShopsCount(index, e.target.value)}
                      className="w-24"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveWing(index)}
                      className="h-8 w-8"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </ScrollArea>

      <div className="text-sm text-muted-foreground">
        Total: {wingsData.length} wing(s), {wingsData.reduce((sum, w) => sum + w.flatsCount, 0)} flat(s), {wingsData.reduce((sum, w) => sum + w.shopsCount, 0)} shop(s)
      </div>
    </div>
  );
}
