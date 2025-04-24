
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileChartColumn, FileSpreadsheet, FileChartPie, Download, CalendarRange, CalendarDays, Building } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import SocietyExpenseReport from './SocietyExpenseReport';
import CollectionReport from './CollectionReport';
import FDDetailsReport from './FDDetailsReport';

interface ReportsSectionProps {
  societies: { id: string, name: string }[];
  selectedSociety: string | null;
  onSocietyChange: (society: string) => void;
}

const ReportsSection = ({ societies, selectedSociety, onSocietyChange }: ReportsSectionProps) => {
  const [activeTab, setActiveTab] = useState('expense');
  const [dateRange, setDateRange] = useState<'custom' | 'monthly'>('monthly');
  const [startDate, setStartDate] = useState(format(new Date(new Date().setDate(1)), 'yyyy-MM-dd')); // First day of current month
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd')); // Today
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'));

  // Handle monthly selection
  const handleMonthChange = (selectedMonth: string) => {
    setMonth(selectedMonth);
    
    // Calculate start and end date from the selected month
    const [year, monthNum] = selectedMonth.split('-').map(Number);
    const startDate = new Date(year, monthNum - 1, 1);
    
    // Get the last day of the month
    const endDate = new Date(year, monthNum, 0);
    
    setStartDate(format(startDate, 'yyyy-MM-dd'));
    setEndDate(format(endDate, 'yyyy-MM-dd'));
  };

  // Generate months for dropdown (last 24 months)
  const getMonthOptions = () => {
    const options = [];
    const today = new Date();
    
    for (let i = 0; i < 24; i++) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const value = format(date, 'yyyy-MM');
      const label = format(date, 'MMMM yyyy');
      options.push({ value, label });
    }
    
    return options;
  };

  const renderTabIcon = (tabName: string) => {
    switch (tabName) {
      case 'expense':
        return <FileChartColumn className="h-5 w-5" />;
      case 'collection':
        return <FileSpreadsheet className="h-5 w-5" />;
      case 'fd':
        return <FileChartPie className="h-5 w-5" />;
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
          <CardTitle className="text-xl font-semibold flex items-center">
            <Download className="h-5 w-5 mr-2" />
            Reports
          </CardTitle>
          
          {/* Society selector */}
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <Select
              value={selectedSociety || ''}
              onValueChange={onSocietyChange}
            >
              <SelectTrigger className="w-full sm:w-[200px] flex items-center gap-2">
                <Building className="h-4 w-4" />
                <SelectValue placeholder="Select Society" />
              </SelectTrigger>
              <SelectContent>
                {societies.map((society) => (
                  <SelectItem key={society.id} value={society.id}>
                    {society.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Date range selector */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Button 
                variant={dateRange === 'monthly' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setDateRange('monthly')}
                className="flex items-center gap-1"
              >
                <CalendarDays className="h-4 w-4" />
                Monthly
              </Button>
              <Button 
                variant={dateRange === 'custom' ? 'default' : 'outline'} 
                size="sm"
                onClick={() => setDateRange('custom')}
                className="flex items-center gap-1"
              >
                <CalendarRange className="h-4 w-4" />
                Custom Range
              </Button>
            </div>
            
            <div className="w-full sm:w-auto flex flex-wrap gap-2">
              {dateRange === 'monthly' ? (
                <Select
                  value={month}
                  onValueChange={handleMonthChange}
                >
                  <SelectTrigger className="w-full sm:w-[200px]">
                    <SelectValue placeholder="Select Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {getMonthOptions().map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">From:</span>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="rounded-md border border-input px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">To:</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="rounded-md border border-input px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
          
          {/* Report tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="expense" className="flex items-center gap-2">
                {renderTabIcon('expense')}
                <span className="hidden sm:inline">Society Expense</span>
                <span className="sm:hidden">Expense</span>
              </TabsTrigger>
              <TabsTrigger value="collection" className="flex items-center gap-2">
                {renderTabIcon('collection')}
                <span className="hidden sm:inline">Collection Report</span>
                <span className="sm:hidden">Collection</span>
              </TabsTrigger>
              <TabsTrigger value="fd" className="flex items-center gap-2">
                {renderTabIcon('fd')}
                <span className="hidden sm:inline">FD Details</span>
                <span className="sm:hidden">FD</span>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="expense" className="mt-4">
              {selectedSociety ? (
                <SocietyExpenseReport 
                  societyId={selectedSociety} 
                  startDate={startDate} 
                  endDate={endDate} 
                />
              ) : (
                <div className="text-center p-8 text-muted-foreground">
                  Please select a society to view the expense report.
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="collection" className="mt-4">
              {selectedSociety ? (
                <CollectionReport 
                  societyId={selectedSociety} 
                  startDate={startDate} 
                  endDate={endDate} 
                />
              ) : (
                <div className="text-center p-8 text-muted-foreground">
                  Please select a society to view the collection report.
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="fd" className="mt-4">
              {selectedSociety ? (
                <FDDetailsReport 
                  societyId={selectedSociety} 
                  startDate={startDate} 
                  endDate={endDate} 
                />
              ) : (
                <div className="text-center p-8 text-muted-foreground">
                  Please select a society to view the FD details.
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </CardContent>
    </Card>
  );
};

export default ReportsSection;
