import React, { useState, useEffect } from 'react';
import {
  TreeView,
  TreeItem,
  ExpandMoreIcon,
  ChevronRightIcon,
  SearchIcon,
  FilterListIcon,
  IconButton,
  TextField,
  Box,
  Paper,
  Typography,
  Chip,
  CircularProgress
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const EquipmentTree = () => {
  const [treeData, setTreeData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expanded, setExpanded] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTreeData();
  }, []);

  const fetchTreeData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/equipment/tree/hierarchy');
      setTreeData(response.data);
      
      // بسط کردن تمام سطوح اولیه
      const initialExpanded = getAllIds(response.data);
      setExpanded(initialExpanded);
    } catch (error) {
      console.error('Error fetching tree data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAllIds = (nodes) => {
    let ids = [];
    nodes.forEach(node => {
      ids.push(node.id);
      if (node.children) {
        ids = [...ids, ...getAllIds(node.children)];
      }
    });
    return ids;
  };

  const handleToggle = (event, nodeIds) => {
    setExpanded(nodeIds);
  };

  const handleSelect = (node) => {
    if (node.type === 'equipment') {
      navigate(`/equipment/${node.id}`);
    }
  };

  const renderTree = (nodes) => {
    return nodes.map((node) => (
      <TreeItem
        key={node.id}
        nodeId={node.id}
        label={
          <Box sx={{ display: 'flex', alignItems: 'center', py: 0.5 }}>
            {getNodeIcon(node.type)}
            <Typography variant="body2" sx={{ ml: 1 }}>
              {node.name}
            </Typography>
            {node.code && (
              <Chip
                label={node.code}
                size="small"
                sx={{ ml: 1, height: 20 }}
              />
            )}
            {node.status && (
              <Chip
                label={getStatusLabel(node.status)}
                size="small"
                color={getStatusColor(node.status)}
                sx={{ ml: 1, height: 20 }}
              />
            )}
            {node.equipment_count > 0 && (
              <Chip
                label={`${node.equipment_count} تجهیز`}
                size="small"
                variant="outlined"
                sx={{ ml: 1, height: 20 }}
              />
            )}
          </Box>
        }
        onClick={() => handleSelect(node)}
      >
        {Array.isArray(node.children)
          ? renderTree(node.children)
          : null}
      </TreeItem>
    ));
  };

  const getNodeIcon = (type) => {
    const icons = {
      site: '🏭',
      department: '🏢',
      unit: '🔧',
      category: '📁',
      equipment: '⚙️'
    };
    return icons[type] || '📄';
  };

  const getStatusColor = (status) => {
    const colors = {
      operational: 'success',
      warning: 'warning',
      critical: 'error',
      maintenance: 'info',
      offline: 'default'
    };
    return colors[status] || 'default';
  };

  const getStatusLabel = (status) => {
    const labels = {
      operational: 'در حال کار',
      warning: 'هشدار',
      critical: 'خراب',
      maintenance: 'در حال تعمیر',
      offline: 'خاموش'
    };
    return labels[status] || status;
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Paper elevation={2} sx={{ p: 2, height: '100%' }}>
      <Box sx={{ mb: 2, display: 'flex', gap: 1 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="جستجو در درخت سازمانی..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: <SearchIcon sx={{ mr: 1, color: 'action.active' }} />,
          }}
        />
        <IconButton>
          <FilterListIcon />
        </IconButton>
      </Box>

      <Box sx={{ height: 'calc(100vh - 200px)', overflow: 'auto' }}>
        <TreeView
          aria-label="equipment hierarchy tree"
          defaultCollapseIcon={<ExpandMoreIcon />}
          defaultExpandIcon={<ChevronRightIcon />}
          expanded={expanded}
          onNodeToggle={handleToggle}
        >
          {renderTree(treeData)}
        </TreeView>
      </Box>

      <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
        <Typography variant="caption" color="text.secondary">
          🏭 {treeData.length} سایت • 🔧 {countEquipment(treeData)} تجهیز
        </Typography>
      </Box>
    </Paper>
  );
};

const countEquipment = (nodes) => {
  let count = 0;
  nodes.forEach(node => {
    if (node.type === 'equipment') {
      count++;
    }
    if (node.children) {
      count += countEquipment(node.children);
    }
  });
  return count;
};

export default EquipmentTree;