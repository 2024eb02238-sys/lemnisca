import { useState, useEffect } from 'react'
import { ArrowLeft, Loader2, ArrowRight, Sparkles, AlertTriangle, X, CheckCircle } from 'lucide-react'
import Overview from '../components/Overview'
import Variables from '../components/Variables'
import BatchSelector from '../components/BatchSelector'
import TimeSeriesChart from '../components/TimeSeriesChart'
import CrossBatchComparison from '../components/CrossBatchComparison'
import QualityPanel from '../components/QualityPanel'
import TemporalInsights from '../components/TemporalInsights'
import RelationshipsPanel from '../components/RelationshipsPanel'

// Skeleton components
function SkeletonBox({ className }) {
  return <div className={`bg-gray-200 animate-pulse rounded-lg ${className}`} />
}

function LoadingSkeleton({ fileName }) {
  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <ArrowLeft className="w-4 h-4" />
              Back
            </div>
            <div className="h-6 w-px bg-gray-200"></div>
            <div className="flex items-center gap-2">
              <span className="text-sm tracking-[0.2em] font-medium">LEMNISCA</span>
            </div>
          </div>
          <div className="text-sm text-gray-500">
            Insight Layer
          </div>
        </div>
      </header>

      {/* Loading Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Loading indicator */}
        <div className="mb-8 flex items-center justify-center">
          <div className="bg-white rounded-xl border border-gray-200 px-8 py-6 flex items-center gap-4">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            <div>
              <p className="font-medium text-gray-900">Analyzing dataset...</p>
              <p className="text-sm text-gray-500">{fileName || 'Processing your data'}</p>
            </div>
          </div>
        </div>

        {/* Skeleton Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-5">
              <SkeletonBox className="h-4 w-20 mb-3" />
              <SkeletonBox className="h-8 w-16 mb-2" />
              <SkeletonBox className="h-3 w-24" />
            </div>
          ))}
        </div>


        {/* Skeleton Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <SkeletonBox className="h-5 w-20 mb-4" />
              {[...Array(6)].map((_, i) => (
                <div key={i} className="py-3 border-b border-gray-100 last:border-0">
                  <SkeletonBox className="h-4 w-32 mb-2" />
                  <SkeletonBox className="h-3 w-24" />
                </div>
              ))}
            </div>
          </div>

          {/* Main Panel */}
          <div className="lg:col-span-9">
            <div className="bg-white rounded-xl border border-gray-200">
              <div className="border-b border-gray-200 px-6 py-3">
                <div className="flex gap-6">
                  {['Time Series', 'Temporal', 'Comparison', 'Relationships', 'Quality'].map((_, i) => (
                    <SkeletonBox key={i} className="h-4 w-20" />
                  ))}
                </div>
              </div>
              <div className="p-6">
                <SkeletonBox className="h-5 w-40 mb-2" />
                <SkeletonBox className="h-4 w-64 mb-6" />
                <SkeletonBox className="h-80 w-full" />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function InsightsPage({ insights, onReset, loading, fileName, onGoToModel }) {
  const [selectedBatches, setSelectedBatches] = useState([])
  const [selectedVariable, setSelectedVariable] = useState(null)
  const [activeTab, setActiveTab] = useState('timeseries')
  const [showQualityModal, setShowQualityModal] = useState(false)
  const [ignoredIssues, setIgnoredIssues] = useState(new Set()) // Lifted state for ignored issues

  // Update selections when insights load
  useEffect(() => {
    if (insights) {
      setSelectedBatches(insights.overview?.batches?.slice(0, 3) || [])
      setSelectedVariable(insights.overview?.numeric_variables?.[0] || null)
    }
  }, [insights])

  // Show skeleton while loading
  if (loading || !insights) {
    return <LoadingSkeleton fileName={fileName} />
  }

  const tabs = [
    { id: 'timeseries', label: 'Time Series' },
    { id: 'temporal', label: 'Temporal Analysis' },
    { id: 'comparison', label: 'Batch Comparison' },
    { id: 'relationships', label: 'Relationships' },
    { id: 'quality', label: 'Data Quality' },
  ]

  const qualityVariables = insights.quality?.variables || []
  
  // Get quality issues
  const qualityFlags = insights.quality?.overall?.flags || []
  const qualityScore = insights.quality?.overall?.score || 100
  const columnIssues = insights.quality?.overall?.column_issues || []
  
  // Filter out ignored issues for the modal
  const activeColumnIssues = columnIssues.filter((_, i) => !ignoredIssues.has(i))
  
  const hasActiveQualityIssues = activeColumnIssues.length > 0
  
  const issues = qualityFlags.map(flag => ({
    type: flag.split(':')[0],
    severity: flag.includes('high') ? 'high' : 'warning',
    variable: 'Dataset',
    description: flag.replace(/_/g, ' ').replace(/:/g, ': ')
  }))

  // Handle move to model training click
  const handleMoveToModel = () => {
    if (hasActiveQualityIssues) {
      setShowQualityModal(true)
    } else {
      onGoToModel()
    }
  }

  // Format flag for display
  const formatFlag = (flag) => {
    return flag
      .replace(/_/g, ' ')
      .replace(/:/g, ': ')
      .replace(/\b\w/g, l => l.toUpperCase())
  }

  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onReset}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-black transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div className="h-6 w-px bg-gray-200"></div>
            <div className="flex items-center gap-2">
              <span className="text-sm tracking-[0.2em] font-medium">LEMNISCA</span>
            </div>
          </div>
          <div className="text-sm text-gray-500">
            {/* Animated border button */}
            <button
              onClick={handleMoveToModel}
              className="group relative rounded-full p-[2px] overflow-hidden"
            >
              {/* Rotating gradient border */}
              <div className="absolute inset-0 rounded-full animate-rotate-border" />
              {/* Inner content */}
              <div className="relative flex items-center gap-2 px-4 py-2 rounded-full bg-white">
                <Sparkles className="w-4 h-4 text-gray-700" />
                <span className="text-sm font-medium text-gray-900">Move to Model Training</span>
                <ArrowRight className="w-4 h-4 text-gray-500 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="space-y-6">
          <Overview overview={insights.overview} quality={insights.quality?.overall} />
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-3 space-y-6">
              <Variables 
                variables={qualityVariables}
                selected={selectedVariable}
                onSelect={setSelectedVariable}
              />
              
              {insights.overview?.is_multi_batch && (
                <BatchSelector
                  batches={insights.overview.batches}
                  selected={selectedBatches}
                  onChange={setSelectedBatches}
                />
              )}
            </div>
            
            <div className="lg:col-span-9 space-y-6">
              <div className="bg-white rounded-xl border border-gray-200">
                <div className="border-b border-gray-200 px-6 py-3 overflow-x-auto">
                  <div className="flex gap-6 min-w-max">
                    {tabs.map(tab => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`
                          text-sm font-medium pb-3 -mb-3 border-b-2 transition-colors whitespace-nowrap
                          ${activeTab === tab.id 
                            ? 'border-black text-black' 
                            : 'border-transparent text-gray-500 hover:text-black'
                          }
                        `}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="p-6">
                  {activeTab === 'timeseries' && (
                    <TimeSeriesChart
                      rawData={insights.plot_ready}
                      variable={selectedVariable}
                      batches={selectedBatches}
                      isMultiBatch={insights.overview?.is_multi_batch}
                      timeColumn={insights.overview?.time_column}
                    />
                  )}
                  
                  {activeTab === 'temporal' && (
                    <TemporalInsights
                      temporal={insights.temporal}
                      variable={selectedVariable}
                      batches={selectedBatches}
                    />
                  )}
                  
                  {activeTab === 'comparison' && (
                    <CrossBatchComparison
                      batchComparison={insights.batch_comparison}
                      variable={selectedVariable}
                    />
                  )}
                  
                  {activeTab === 'relationships' && (
                    <RelationshipsPanel
                      relationships={insights.relationships}
                      selectedVariable={selectedVariable}
                    />
                  )}
                  
                  {activeTab === 'quality' && (
                    <QualityPanel 
                      quality={insights.quality} 
                      ignoredIssues={ignoredIssues}
                      onIgnoreChange={setIgnoredIssues}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Quality Issues Modal */}
      {showQualityModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowQualityModal(false)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Data Quality Issues Detected</h3>
                  <p className="text-sm text-gray-500">Quality Score: {qualityScore.toFixed(0)}%</p>
                </div>
              </div>
              <button onClick={() => setShowQualityModal(false)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            
            {/* Content */}
            <div className="px-6 py-4 overflow-y-auto max-h-[55vh]">
              <p className="text-sm text-gray-600 mb-4">
                The following issues were found in your dataset. These may affect model training quality.
              </p>
              
              {/* Issues with column details - only show non-ignored */}
              {activeColumnIssues.length > 0 && (
                <div className="space-y-4">
                  {activeColumnIssues.map((issueGroup, i) => (
                    <div key={i} className={`rounded-lg border overflow-hidden ${
                      issueGroup.type === 'critical' ? 'border-red-200 bg-red-50' :
                      issueGroup.type === 'warning' ? 'border-amber-200 bg-amber-50' :
                      'border-gray-200 bg-gray-50'
                    }`}>
                      {/* Issue header */}
                      <div className={`px-4 py-2 flex items-center gap-2 ${
                        issueGroup.type === 'critical' ? 'bg-red-100' :
                        issueGroup.type === 'warning' ? 'bg-amber-100' :
                        'bg-gray-100'
                      }`}>
                        <AlertTriangle className={`w-4 h-4 ${
                          issueGroup.type === 'critical' ? 'text-red-600' :
                          issueGroup.type === 'warning' ? 'text-amber-600' :
                          'text-gray-500'
                        }`} />
                        <span className={`text-sm font-medium ${
                          issueGroup.type === 'critical' ? 'text-red-800' :
                          issueGroup.type === 'warning' ? 'text-amber-800' :
                          'text-gray-700'
                        }`}>
                          {issueGroup.issue}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ml-auto ${
                          issueGroup.type === 'critical' ? 'bg-red-200 text-red-700' :
                          issueGroup.type === 'warning' ? 'bg-amber-200 text-amber-700' :
                          'bg-gray-200 text-gray-600'
                        }`}>
                          {issueGroup.columns.length} column{issueGroup.columns.length > 1 ? 's' : ''}
                        </span>
                      </div>
                      
                      {/* Affected columns */}
                      <div className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          {issueGroup.columns.map((col, j) => (
                            <div key={j} className="inline-flex items-center gap-1.5 px-2 py-1 bg-white rounded border border-gray-200">
                              <span className="font-mono text-sm text-gray-900">{col.column}</span>
                              {col.missing_pct !== undefined && (
                                <span className="text-xs text-gray-500">({col.missing_pct}%)</span>
                              )}
                              {col.constant_value !== undefined && col.constant_value !== null && (
                                <span className="text-xs text-gray-500">(={col.constant_value})</span>
                              )}
                              {col.zero_pct !== undefined && (
                                <span className="text-xs text-gray-500">({col.zero_pct}% zeros)</span>
                              )}
                              {col.density !== undefined && (
                                <span className="text-xs text-gray-500">(density: {col.density})</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {activeColumnIssues.length === 0 && qualityFlags.length > 0 && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">General issues detected:</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {qualityFlags.map((flag, i) => (
                      <span key={i} className="text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-full">
                        {formatFlag(flag)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <p className="text-xs text-gray-500 mb-4">
                You can fix these issues by cleaning your dataset and re-uploading, or proceed anyway if these are expected.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowQualityModal(false)
                    onReset()
                  }}
                  className="flex-1 py-2.5 px-4 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-100 transition-colors text-sm font-medium"
                >
                  Re-upload Dataset
                </button>
                <button
                  onClick={() => {
                    setShowQualityModal(false)
                    onGoToModel()
                  }}
                  className="flex-1 py-2.5 px-4 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors text-sm font-medium flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Proceed Anyway
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
